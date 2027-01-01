import { describe, expect, it } from "vitest";
import {
  calculateDivergence,
  classifyModelGroup,
  computeWeightedJaccardDissimilarity,
  rankInverseWeight,
} from "@/lib/analytics/divergence";
import type { ModelRankingEntry, ModelRankingSnapshot } from "@/lib/genrank/types";

function makeEntries(names: string[]): ModelRankingEntry[] {
  return names.map((name, index) => ({
    id: name.toLowerCase(),
    name,
    rank: index + 1,
  }));
}

describe("divergence analytics", () => {
  it("classifies global and domestic AI models accurately", () => {
    expect(
      classifyModelGroup({ modelId: "openai/gpt-5", name: "ChatGPT" }),
    ).toBe("global");
    expect(
      classifyModelGroup({ modelId: "anthropic/claude-4", name: "Claude" }),
    ).toBe("global");
    expect(
      classifyModelGroup({ modelId: "google/ai-overview", name: "Google AI Overview" }),
    ).toBe("global");
    expect(
      classifyModelGroup({
        modelId: "naver/ai-briefing",
        name: "네이버 AI 브리핑",
        provider: "Naver",
      }),
    ).toBe("domestic");
    expect(
      classifyModelGroup({
        modelId: "custom/model",
        name: "네이버 AI탭",
      }),
    ).toBe("domestic");
    expect(
      classifyModelGroup({
        modelId: "custom/override",
        name: "Custom",
        group: "domestic",
      }),
    ).toBe("domestic");
  });

  it("computes inverse rank weights w_r = 6 - r for ranks 1..5", () => {
    expect(rankInverseWeight(1)).toBe(5);
    expect(rankInverseWeight(2)).toBe(4);
    expect(rankInverseWeight(3)).toBe(3);
    expect(rankInverseWeight(4)).toBe(2);
    expect(rankInverseWeight(5)).toBe(1);
    expect(rankInverseWeight(6)).toBe(0);
    expect(rankInverseWeight(0)).toBe(0);
    expect(rankInverseWeight(Number.NaN)).toBe(0);
  });

  it("returns 0 divergence for identical top 5 and 100 for completely disjoint top 5", () => {
    const listA = makeEntries(["A치과", "B치과", "C치과", "D치과", "E치과"]);
    const listB = makeEntries(["F치과", "G치과", "H치과", "I치과", "J치과"]);

    const identical = calculateDivergence({
      globalTop5: listA,
      domesticTop5: listA,
    });
    expect(identical.score).toBe(0);
    expect(identical.similarity).toBe(1);
    expect(identical.level).toBe("low");
    expect(identical.labelKo).toBe("추천이 비슷함");
    expect(identical.method).toBe("group_weighted_jaccard");
    expect(identical.badgeText).toBeNull();

    const disjoint = calculateDivergence({
      globalTop5: listA,
      domesticTop5: listB,
    });
    expect(disjoint.score).toBe(100);
    expect(disjoint.similarity).toBe(0);
    expect(disjoint.level).toBe("high");
    expect(disjoint.labelKo).toBe("차이가 아주 큼");
    expect(disjoint.method).toBe("group_weighted_jaccard");
  });

  it("matches exact weighted Jaccard dissimilarity math", () => {
    // A: X=5, Y=4 ; B: Y=5, X=4 => minSum = 8, maxSum = 10 => sim = 0.8 => divergence = 20
    const swapped = computeWeightedJaccardDissimilarity(
      makeEntries(["X", "Y"]),
      makeEntries(["Y", "X"]),
    );
    expect(swapped.similarity).toBeCloseTo(0.8, 5);
    expect(swapped.divergenceScore).toBe(20);

    // Partial overlap producing medium band (40..69)
    // A: A=5, B=4, C=3 ; B: A=5, D=4, E=3 => minSum=5, maxSum=5+4+3+4+3=19 => sim=5/19 (~0.2632) => 74 (high)
    const highDivergence = calculateDivergence({
      globalTop5: makeEntries(["A", "B", "C"]),
      domesticTop5: makeEntries(["A", "D", "E"]),
    });
    expect(highDivergence.score).toBe(74);
    expect(highDivergence.level).toBe("high");

    // A: A=5, B=4, C=3 ; B: A=5, B=4, D=3 => minSum=9, maxSum=5+4+3+3=15 => sim=0.6 => 40 (medium)
    const mediumDivergence = calculateDivergence({
      globalTop5: makeEntries(["A", "B", "C"]),
      domesticTop5: makeEntries(["A", "B", "D"]),
    });
    expect(mediumDivergence.score).toBe(40);
    expect(mediumDivergence.level).toBe("medium");
    expect(mediumDivergence.labelKo).toBe("차이가 있음");
  });

  it("aggregates multiple models per group before comparing global vs domestic", () => {
    const snapshots: ModelRankingSnapshot[] = [
      {
        model: { modelId: "openai/gpt", name: "ChatGPT", weight: 0.3 },
        rankings: makeEntries(["A", "B", "C", "D", "E"]),
      },
      {
        model: { modelId: "anthropic/claude", name: "Claude", weight: 0.3 },
        rankings: makeEntries(["A", "C", "B", "D", "E"]),
      },
      {
        model: { modelId: "naver/ai-briefing", name: "네이버 AI 브리핑", weight: 0.4 },
        rankings: makeEntries(["X", "Y", "A", "Z", "W"]),
      },
    ];

    const result = calculateDivergence({ modelSnapshots: snapshots });
    expect(result.method).toBe("group_weighted_jaccard");
    expect(result.badgeText).toBeNull();
    expect(result.globalTop5[0]?.name).toBe("A");
    expect(result.domesticTop5[0]?.name).toBe("X");
    expect(result.score).toBeGreaterThan(70);
    expect(result.comparedModelCount).toBe(3);
  });

  it("falls back to pairwise model dissimilarity when domestic group is absent", () => {
    const snapshots: ModelRankingSnapshot[] = [
      {
        model: { modelId: "openai/gpt", name: "ChatGPT" },
        rankings: makeEntries(["A", "B"]),
      },
      {
        model: { modelId: "anthropic/claude", name: "Claude" },
        rankings: makeEntries(["A", "B"]),
      },
      {
        model: { modelId: "google/gemini", name: "Gemini" },
        rankings: makeEntries(["C", "D"]),
      },
    ];

    // Pair (gpt, claude) sim=1; (gpt, gemini) sim=0; (claude, gemini) sim=0 => mean sim=1/3 => divergence=67
    const result = calculateDivergence({ modelSnapshots: snapshots });
    expect(result.method).toBe("pairwise_model_fallback");
    expect(result.badgeText).toBe("전체 AI 모델 간 비교 기준");
    expect(result.score).toBe(67);
    expect(result.level).toBe("medium");
    expect(result.domesticTop5).toEqual([]);
    expect(result.comparedModelCount).toBe(3);
  });

  it("handles insufficient models gracefully without throwing", () => {
    const single = calculateDivergence({
      modelSnapshots: [
        {
          model: { modelId: "openai/gpt", name: "ChatGPT" },
          rankings: makeEntries(["A", "B"]),
        },
      ],
    });
    expect(single.method).toBe("insufficient_models");
    expect(single.score).toBe(0);
    expect(single.badgeText).toBe("AI 1곳 데이터만 있어 비교할 수 없어요");

    const empty = calculateDivergence({ modelSnapshots: [] });
    expect(empty.method).toBe("insufficient_models");
    expect(empty.score).toBe(0);
  });
});
