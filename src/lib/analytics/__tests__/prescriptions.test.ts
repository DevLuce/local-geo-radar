import { describe, expect, it } from "vitest";
import { aggregateCitations } from "@/lib/analytics/citations";
import { generatePrescriptions } from "@/lib/analytics/prescriptions";
import type {
  DivergenceResult,
  OpportunityResult,
  RepresentativeQuestion,
} from "@/lib/genrank/types";

function makeDivergence(score: number): DivergenceResult {
  return {
    score,
    similarity: Number(((100 - score) / 100).toFixed(4)),
    level: score >= 70 ? "high" : score >= 40 ? "medium" : "low",
    labelKo:
      score >= 70 ? "차이가 아주 큼" : score >= 40 ? "차이가 있음" : "추천이 비슷함",
    method: "group_weighted_jaccard",
    badgeText: null,
    globalTop5: [],
    domesticTop5: [],
    comparedModelCount: 6,
  };
}

function makeOpportunity(score: number): OpportunityResult {
  return {
    score,
    grade: score >= 80 ? "S" : score >= 60 ? "A" : score >= 40 ? "B" : "C",
    components: {
      ciOverlapScore: score,
      volatilityScore: score,
      fragmentationScore: score,
    },
    formulaMeta: {
      ciOverlapMethod: "rate_gap_fallback",
      volatilityMethod: "model_leader_dispersion_only",
      fragmentationMethod: "top3_share_ratio",
      notes: [],
    },
  };
}

const SAMPLE_QUESTIONS: RepresentativeQuestion[] = [
  { slug: "q1", text: "강남역 야간진료 치과 추천해줘" },
  { slug: "q2", text: "강남 임플란트 잘하는 치과 어디야?" },
];

describe("deterministic GEO prescription engine", () => {
  it("triggers R1..R6 in local mode, sorts by priority, and caps at 5 items", () => {
    // R1 (blog 35%), R2 (place 15%), R5 (youtube 15%), R6 (official 15 + vertical 20 = 35%)
    const citations = aggregateCitations([
      { domain: "blog.naver.com", count: 35 },
      { domain: "place.naver.com", count: 15 },
      { domain: "youtube.com", count: 15 },
      { domain: "modoodoc.com", count: 20 },
      { domain: "clinic.co.kr", count: 15 },
    ]);

    const prescriptions = generatePrescriptions({
      mode: "local",
      categoryName: "치과",
      regionName: "강남",
      divergence: makeDivergence(68), // triggers R3
      opportunity: makeOpportunity(74), // triggers R4
      citations,
      questions: SAMPLE_QUESTIONS,
    });

    expect(prescriptions).toHaveLength(5);
    expect(prescriptions.map((p) => p.ruleId)).toEqual([
      "R1",
      "R2",
      "R3",
      "R4",
      "R5",
    ]);
    expect(prescriptions[0]?.priority).toBe("urgent");
    expect(prescriptions[0]?.exampleQuestions).toContain(
      "강남역 야간진료 치과 추천해줘",
    );
    expect(prescriptions.every((p) => !p.isFallback)).toBe(true);
  });

  it("disables local-only R2 and R5 in brand mode (Case C compatibility)", () => {
    const citations = aggregateCitations([
      { domain: "blog.naver.com", count: 35 },
      { domain: "place.naver.com", count: 20 },
      { domain: "daangn.com", count: 15 },
      { domain: "youtube.com", count: 10 },
      { domain: "brand-official.com", count: 20 },
    ]);

    const prescriptions = generatePrescriptions({
      mode: "brand",
      categoryName: "비타민 영양제",
      divergence: makeDivergence(62), // R3
      opportunity: makeOpportunity(65), // R4
      citations,
      questions: [{ text: "종합비타민 브랜드 추천" }],
    });

    const ruleIds = prescriptions.map((p) => p.ruleId);
    expect(ruleIds).not.toContain("R2");
    expect(ruleIds).not.toContain("R5");
    expect(ruleIds).toEqual(["R1", "R3", "R4", "R6"]);
  });

  it("supplements with top channels and representative questions when fewer than 3 rules match", () => {
    // No R1 (<35%), no R2 (<15%), no R3 (<50), no R4 (<60), no R5 (<10%), no R6 (<20%)
    const citations = aggregateCitations([
      { domain: "blog.naver.com", count: 30 },
      { domain: "cafe.naver.com", count: 30 },
      { domain: "tistory.com", count: 25 },
      { domain: "clinic.co.kr", count: 15 },
    ]);

    const prescriptions = generatePrescriptions({
      mode: "local",
      categoryName: "학원",
      regionName: "분당",
      divergence: makeDivergence(25),
      opportunity: makeOpportunity(35),
      citations,
      questions: SAMPLE_QUESTIONS,
    });

    expect(prescriptions.length).toBeGreaterThanOrEqual(3);
    expect(prescriptions.length).toBeLessThanOrEqual(5);
    expect(prescriptions.filter((p) => p.ruleId === "FALLBACK_CHANNEL")).toHaveLength(2);
    expect(prescriptions.some((p) => p.ruleId === "FALLBACK_QUESTION")).toBe(true);
    expect(prescriptions.every((p) => p.isFallback)).toBe(true);
  });

  it("still guarantees at least 3 prescriptions when citations and questions are completely empty", () => {
    const citations = aggregateCitations([]);
    const prescriptions = generatePrescriptions({
      mode: "brand",
      categoryName: "클라우드 스토리지",
      divergence: makeDivergence(10),
      opportunity: makeOpportunity(20),
      citations,
      questions: [],
    });

    expect(prescriptions).toHaveLength(3);
    expect(prescriptions.every((p) => p.ruleId === "FALLBACK_BASELINE")).toBe(true);
  });

  it("respects exact rule thresholds at boundary values", () => {
    const belowThreshold = generatePrescriptions({
      mode: "local",
      categoryName: "피부과",
      regionName: "서초",
      divergence: makeDivergence(49),
      opportunity: makeOpportunity(59),
      citations: aggregateCitations([
        { domain: "blog.naver.com", count: 34 },
        { domain: "place.naver.com", count: 14 },
        { domain: "youtube.com", count: 9 },
        { domain: "daangn.com", count: 9 },
        { domain: "clinic.co.kr", count: 19 },
        { domain: "cafe.naver.com", count: 15 },
      ]),
      questions: SAMPLE_QUESTIONS,
    });
    expect(belowThreshold.every((p) => p.isFallback)).toBe(true);

    const atThreshold = generatePrescriptions({
      mode: "local",
      categoryName: "피부과",
      regionName: "서초",
      divergence: makeDivergence(50),
      opportunity: makeOpportunity(60),
      citations: aggregateCitations([
        { domain: "blog.naver.com", count: 35 },
        { domain: "place.naver.com", count: 15 },
        { domain: "youtube.com", count: 10 },
        { domain: "clinic.co.kr", count: 20 },
        { domain: "cafe.naver.com", count: 20 },
      ]),
      questions: SAMPLE_QUESTIONS,
    });
    expect(atThreshold.every((p) => !p.isFallback)).toBe(true);
    expect(atThreshold.map((p) => p.ruleId)).toEqual([
      "R1",
      "R2",
      "R3",
      "R4",
      "R5",
    ]);
  });
});
