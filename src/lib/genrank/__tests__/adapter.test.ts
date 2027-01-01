import { describe, expect, it } from "vitest";
import {
  adaptRegionalQuestionToDiagnosis,
  adaptRegionalQuestionToOverviewItem,
  parseDiagnosisKey,
} from "@/lib/genrank/adapter";
import type { GenRankQuestionResultsResponseRaw } from "@/lib/genrank/types";

function buildSyntheticRegionalFixture(): GenRankQuestionResultsResponseRaw {
  return {
    question: {
      id: "q-synth-001",
      slug: "services-health-dental--seoul-gangnam",
      text: "강남 치과 추천해 줘",
      status: "active",
      region_id: "befffe4d-52bd-4197-83cc-1cb24b6e9884",
      intent: "best",
      categories: ["services-health-dental"],
    },
    week_start: "2026-12-27",
    methodology_version: "7.3",
    models: [
      {
        model_id: "openai/gpt-6-luna",
        name: "GPT-6 Luna",
        provider: "OpenAI",
        weight: 0.18,
        collection: "api",
      },
      {
        model_id: "anthropic/claude-haiku-5.5",
        name: "Claude Haiku 5.5",
        provider: "Anthropic",
        weight: 0.13,
        collection: "api",
      },
      {
        model_id: "google/gemini-3.5-flash-lite",
        name: "Gemini 3.5 Flash-Lite",
        provider: "Google",
        weight: 0.12,
        collection: "api",
      },
      {
        model_id: "serpapi/google-ai-overview",
        name: "Google AI Overviews",
        provider: "Google",
        weight: 0.13,
        collection: "api",
      },
      {
        model_id: "serpapi/naver-ai-overview",
        name: "Naver AI Briefing",
        provider: "Naver",
        weight: 0.33,
        collection: "api",
      },
      {
        model_id: "serpapi/naver-ai-mode",
        name: "Naver AI Tab",
        provider: "Naver",
        weight: 0.11,
        collection: "api",
      },
    ],
    entities: [
      { id: "e1", slug: "alpha-dental", name: "알파치과" },
      { id: "e2", slug: "beta-dental", name: "베타치과" },
      { id: "e3", slug: "gamma-dental", name: "감마치과" },
      { id: "e4", slug: "delta-dental", name: "델타치과" },
      { id: "e5", slug: "epsilon-dental", name: "엡실론치과" },
    ],
    responses: [
      {
        model_id: "openai/gpt-6-luna",
        status: "ok",
        entities: [
          { id: "e1", name: "알파치과", rank: 1 },
          { id: "e2", name: "베타치과", rank: 2 },
        ],
        citations: [
          {
            url: "https://blog.naver.com/sample/1",
            domain: "blog.naver.com",
            title: "강남 치과 추천 후기",
            type: "portal",
          },
          {
            url: "https://www.modoodoc.com/hospital/1",
            domain: "modoodoc.com",
            title: "모두닥 치과 비교",
            type: "directory",
          },
        ],
      },
      {
        model_id: "anthropic/claude-haiku-5.5",
        status: "ok",
        entities: [
          { id: "e1", name: "알파치과", rank: 1 },
          { id: "e3", name: "감마치과", rank: 2 },
        ],
        citations: [
          {
            url: "https://blog.naver.com/sample/2",
            domain: "blog.naver.com",
            title: "강남 임플란트 정리",
            type: "portal",
          },
        ],
      },
      {
        model_id: "google/gemini-3.5-flash-lite",
        status: "ok",
        entities: [{ id: "e2", name: "베타치과", rank: 1 }],
        citations: [
          {
            url: "https://alpha-dental.co.kr/faq",
            domain: "alpha-dental.co.kr",
            title: "알파치과 FAQ",
            type: "other",
          },
        ],
      },
      {
        model_id: "serpapi/google-ai-overview",
        status: "ok",
        entities: [{ id: "e1", name: "알파치과", rank: 1 }],
        citations: [
          {
            url: "https://blog.naver.com/sample/3",
            domain: "blog.naver.com",
            title: "강남역 치과 비교",
            type: "portal",
          },
        ],
      },
      {
        model_id: "serpapi/naver-ai-overview",
        status: "ok",
        entities: [
          { id: "e4", name: "델타치과", rank: 1 },
          { id: "e5", name: "엡실론치과", rank: 2 },
        ],
        citations: [
          {
            url: "https://place.naver.com/hospital/99",
            domain: "place.naver.com",
            title: "델타치과 플레이스",
            type: "directory",
          },
          {
            url: "https://blog.naver.com/sample/4",
            domain: "blog.naver.com",
            title: "델타치과 방문기",
            type: "portal",
          },
        ],
      },
      {
        model_id: "serpapi/naver-ai-mode",
        status: "ok",
        entities: [
          { id: "e4", name: "델타치과", rank: 1 },
          { id: "e3", name: "감마치과", rank: 2 },
        ],
        citations: [
          {
            url: "https://place.naver.com/hospital/100",
            domain: "place.naver.com",
            title: "감마치과 플레이스",
            type: "directory",
          },
        ],
      },
    ],
    cells_4w: {
      from_week: "2026-12-06",
      to_week: "2026-12-27",
      cells: [
        // Global models favor e1, e2, e3
        { entity_id: "e1", model_id: "openai/gpt-6-luna", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e2", model_id: "openai/gpt-6-luna", trials: 4, mentions: 3, mean_rank: 2 },
        { entity_id: "e1", model_id: "anthropic/claude-haiku-5.5", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e3", model_id: "anthropic/claude-haiku-5.5", trials: 4, mentions: 2, mean_rank: 2 },
        { entity_id: "e2", model_id: "google/gemini-3.5-flash-lite", trials: 4, mentions: 3, mean_rank: 1 },
        { entity_id: "e1", model_id: "serpapi/google-ai-overview", trials: 4, mentions: 3, mean_rank: 1 },
        // Naver domestic models favor e4, e5
        { entity_id: "e4", model_id: "serpapi/naver-ai-overview", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e5", model_id: "serpapi/naver-ai-overview", trials: 4, mentions: 3, mean_rank: 2 },
        { entity_id: "e4", model_id: "serpapi/naver-ai-mode", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e3", model_id: "serpapi/naver-ai-mode", trials: 4, mentions: 2, mean_rank: 2 },
      ],
    },
  };
}

describe("GenRank regional adapter", () => {
  it("parses valid diagnosis keys and rejects malformed or unsafe keys", () => {
    expect(parseDiagnosisKey("services-health-dental--seoul-gangnam")).toEqual({
      diagnosisKey: "services-health-dental--seoul-gangnam",
      industryKey: "services-health-dental",
      regionSlug: "seoul-gangnam",
    });

    expect(parseDiagnosisKey("no-separator")).toBeNull();
    expect(parseDiagnosisKey("a--b--c")).toBeNull();
    expect(parseDiagnosisKey("../etc--passwd")).toBeNull();
    expect(parseDiagnosisKey("--seoul-gangnam")).toBeNull();
    expect(parseDiagnosisKey("services-health-dental--")).toBeNull();
  });

  it("adapts a 6-model regional question response into a full DiagnosisResult", () => {
    const raw = buildSyntheticRegionalFixture();
    const result = adaptRegionalQuestionToDiagnosis(raw, {
      industryName: "치과",
      runId: "run-2026-12-27",
    });

    expect(result.diagnosisKey).toBe("services-health-dental--seoul-gangnam");
    expect(result.categoryName).toBe("치과");
    expect(result.regionSlug).toBe("seoul-gangnam");
    expect(result.regionName).toBe("서울 강남구");
    expect(result.weekStart).toBe("2026-12-27");
    expect(result.windowFromWeek).toBe("2026-12-06");
    expect(result.methodologyVersion).toBe("7.3");
    expect(result.modelSnapshots).toHaveLength(6);

    // Divergence should compare global vs domestic groups (high divergence in fixture)
    expect(result.divergence.method).toBe("group_weighted_jaccard");
    expect(result.divergence.globalTop5[0]?.name).toBe("알파치과");
    expect(result.divergence.domesticTop5[0]?.name).toBe("델타치과");
    expect(result.divergence.score).toBeGreaterThanOrEqual(70);

    // Opportunity should apply documented fallbacks honestly
    expect(result.opportunity.formulaMeta.ciOverlapMethod).toBe("rate_gap_fallback");
    expect(result.opportunity.formulaMeta.volatilityMethod).toBe(
      "model_leader_dispersion_only",
    );

    // Citations: 4 naver_blog, 2 naver_place, 1 vertical_media, 1 official_other = 8 total
    expect(result.citations.totalCount).toBe(8);
    expect(result.citations.shareByChannel.naver_blog).toBe(50);
    expect(result.citations.shareByChannel.naver_place).toBe(25);
    expect(result.topCitedUrls?.length).toBeGreaterThan(0);

    // Deterministic prescriptions: R1 (blog 50%), R2 (place 25%), R3 (divergence >= 50), ...
    expect(result.prescriptions.length).toBeGreaterThanOrEqual(3);
    expect(result.prescriptions.length).toBeLessThanOrEqual(5);
    expect(result.prescriptions.some((p) => p.ruleId === "R1")).toBe(true);
    expect(result.prescriptions.some((p) => p.ruleId === "R2")).toBe(true);
    expect(result.prescriptions.some((p) => p.ruleId === "R3")).toBe(true);
    expect(result.prescriptions[0]?.exampleQuestions).toContain("강남 치과 추천해 줘");
  });

  it("handles missing cells_4w and missing domestic models gracefully via fallbacks", () => {
    const raw = buildSyntheticRegionalFixture();
    raw.cells_4w = null;
    raw.models = raw.models.filter((m) => m.provider !== "Naver");
    raw.responses = raw.responses.filter((r) => !r.model_id.includes("naver"));

    const result = adaptRegionalQuestionToDiagnosis(raw, {
      industryName: "치과",
    });

    expect(result.rankings.length).toBeGreaterThan(0);
    expect(result.divergence.method).toBe("pairwise_model_fallback");
    expect(result.divergence.badgeText).toBe("전체 AI 모델 간 편차 기준");
    expect(result.prescriptions.length).toBeGreaterThanOrEqual(3);
  });

  it("adapts a regional question response into a RegionOverviewItem with SVG coordinates", () => {
    const raw = buildSyntheticRegionalFixture();
    const item = adaptRegionalQuestionToOverviewItem(raw, {
      industryName: "치과",
    });

    expect(item).not.toBeNull();
    expect(item?.regionSlug).toBe("seoul-gangnam");
    expect(item?.shortRegionName).toBe("강남");
    expect(item?.macroRegion).toBe("seoul");
    expect(item?.x).toBeGreaterThan(0);
    expect(item?.y).toBeGreaterThan(0);
    expect(item?.globalLeader).toBe("알파치과");
    expect(item?.domesticLeader).toBe("델타치과");
    expect(item?.topCitationChannel).toBe("naver_blog");
    expect(item?.topCitationSharePct).toBe(50);
  });
});
