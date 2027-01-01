import { describe, expect, it } from "vitest";
import {
  calculateCiOverlapScore,
  calculateFragmentationScore,
  calculateLeaderDispersionScore,
  calculateOpportunity,
  calculateVolatilityScore,
  getOpportunityGrade,
} from "@/lib/analytics/opportunity";
import type { ModelRankingSnapshot, RankedEntity } from "@/lib/genrank/types";

describe("opportunity analytics", () => {
  it("assigns S/A/B/C grades accurately at exact boundaries", () => {
    expect(getOpportunityGrade(100)).toBe("S");
    expect(getOpportunityGrade(80)).toBe("S");
    expect(getOpportunityGrade(79)).toBe("A");
    expect(getOpportunityGrade(60)).toBe("A");
    expect(getOpportunityGrade(59)).toBe("B");
    expect(getOpportunityGrade(40)).toBe("B");
    expect(getOpportunityGrade(39)).toBe("C");
    expect(getOpportunityGrade(0)).toBe("C");
  });

  it("computes 95% CI overlap score when CI bounds are provided", () => {
    const identicalCi: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 30, ci95: { lower: 20, upper: 40 } },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 29, ci95: { lower: 20, upper: 40 } },
    ];
    expect(calculateCiOverlapScore(identicalCi)).toEqual({
      score: 100,
      method: "ci95_overlap",
    });

    const disjointCi: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 50, ci95: { lower: 45, upper: 55 } },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 20, ci95: { lower: 15, upper: 25 } },
    ];
    expect(calculateCiOverlapScore(disjointCi)).toEqual({
      score: 0,
      method: "ci95_overlap",
    });

    // Leader [25, 45], #2 [15, 35] => overlap=10, union=30 => 33
    const partialCi: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 35, ci95: { lower: 25, upper: 45 } },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 25, ci95: { lower: 15, upper: 35 } },
    ];
    expect(calculateCiOverlapScore(partialCi)).toEqual({
      score: 33,
      method: "ci95_overlap",
    });
  });

  it("falls back to clamp(100 - (rate1 - rate2) * 3, 0, 100) when 95% CI is missing", () => {
    const closeGap: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 32 },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 28 },
    ];
    // 100 - (32 - 28) * 3 = 88
    expect(calculateCiOverlapScore(closeGap)).toEqual({
      score: 88,
      method: "rate_gap_fallback",
    });

    const wideGap: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 80 },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 20 },
    ];
    // 100 - 180 => clamped to 0
    expect(calculateCiOverlapScore(wideGap)).toEqual({
      score: 0,
      method: "rate_gap_fallback",
    });
  });

  it("computes volatility with rank delta + model leader dispersion and falls back when delta is missing", () => {
    const unanimousModels: ModelRankingSnapshot[] = [
      { model: { modelId: "m1", name: "M1" }, rankings: [{ id: "a", name: "A", rank: 1 }] },
      { model: { modelId: "m2", name: "M2" }, rankings: [{ id: "a", name: "A", rank: 1 }] },
      { model: { modelId: "m3", name: "M3" }, rankings: [{ id: "a", name: "A", rank: 1 }] },
    ];
    expect(calculateLeaderDispersionScore(unanimousModels)).toBe(0);

    const splitModels: ModelRankingSnapshot[] = [
      { model: { modelId: "m1", name: "M1" }, rankings: [{ id: "a", name: "A", rank: 1 }] },
      { model: { modelId: "m2", name: "M2" }, rankings: [{ id: "b", name: "B", rank: 1 }] },
      { model: { modelId: "m3", name: "M3" }, rankings: [{ id: "c", name: "C", rank: 1 }] },
      { model: { modelId: "m4", name: "M4" }, rankings: [{ id: "d", name: "D", rank: 1 }] },
    ];
    expect(calculateLeaderDispersionScore(splitModels)).toBe(100);

    // No previous rank delta -> falls back to leader dispersion only
    const noDeltaRankings: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, inclusionRatePct: 30 },
      { id: "b", name: "B", rank: 2, inclusionRatePct: 28 },
    ];
    expect(
      calculateVolatilityScore({
        rankings: noDeltaRankings,
        modelSnapshots: splitModels,
      }),
    ).toEqual({
      score: 100,
      method: "model_leader_dispersion_only",
    });

    // With previousRank delta: avgAbsDelta = (|3-1| + |1-2|) / 2 = 1.5 => rankDeltaScore = 37.5
    // Combined with unanimousModels (0): (37.5 + 0) / 2 = 18.75 => 19
    const withDeltaRankings: RankedEntity[] = [
      { id: "a", name: "A", rank: 1, previousRank: 3 },
      { id: "b", name: "B", rank: 2, previousRank: 1 },
    ];
    expect(
      calculateVolatilityScore({
        rankings: withDeltaRankings,
        modelSnapshots: unanimousModels,
      }),
    ).toEqual({
      score: 19,
      method: "rank_delta_and_dispersion",
    });
  });

  it("computes fragmentation score clamp((1 - top3Share) * 120, 0, 100)", () => {
    expect(calculateFragmentationScore({ top3Share: 0.5 })).toBe(60);
    expect(calculateFragmentationScore({ top3Share: 0.1 })).toBe(100);
    expect(calculateFragmentationScore({ top3Share: 1.0 })).toBe(0);
    expect(calculateFragmentationScore({ top3Share: 0.0 })).toBe(100);

    // Derive from entity scores when top3Share is omitted: top3 = 60, total = 100 => share=0.6 => (0.4)*120=48
    const derived = calculateFragmentationScore({
      rankings: [
        { id: "1", name: "1", rank: 1, score: 25 },
        { id: "2", name: "2", rank: 2, score: 20 },
        { id: "3", name: "3", rank: 3, score: 15 },
        { id: "4", name: "4", rank: 4, score: 20 },
        { id: "5", name: "5", rank: 5, score: 20 },
      ],
    });
    expect(derived).toBe(48);
  });

  it("combines all three components with 40/35/25 weights and exposes formula metadata", () => {
    const result = calculateOpportunity({
      rankings: [
        { id: "a", name: "A", rank: 1, inclusionRatePct: 30 },
        { id: "b", name: "B", rank: 2, inclusionRatePct: 26 },
        { id: "c", name: "C", rank: 3, inclusionRatePct: 20 },
      ],
      modelSnapshots: [
        { model: { modelId: "m1", name: "M1" }, rankings: [{ id: "a", name: "A", rank: 1 }] },
        { model: { modelId: "m2", name: "M2" }, rankings: [{ id: "b", name: "B", rank: 1 }] },
        { model: { modelId: "m3", name: "M3" }, rankings: [{ id: "c", name: "C", rank: 1 }] },
      ],
      top3Share: 0.4,
    });

    // ciOverlap = 100 - 4*3 = 88 (40% -> 35.2)
    // volatility = 100 (35% -> 35.0)
    // fragmentation = (1 - 0.4)*120 = 72 (25% -> 18.0)
    // total = 88.2 => 88 (Grade S)
    expect(result.components).toEqual({
      ciOverlapScore: 88,
      volatilityScore: 100,
      fragmentationScore: 72,
    });
    expect(result.score).toBe(88);
    expect(result.grade).toBe("S");
    expect(result.formulaMeta.ciOverlapMethod).toBe("rate_gap_fallback");
    expect(result.formulaMeta.volatilityMethod).toBe("model_leader_dispersion_only");
    expect(result.formulaMeta.notes.length).toBe(3);
  });
});
