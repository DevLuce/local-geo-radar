import { describe, expect, it } from "vitest";
import { evaluateShopExposure } from "@/lib/analytics/shop-check";
import { adaptRegionalQuestionToDiagnosis } from "@/lib/genrank/adapter";
import type { GenRankQuestionResultsResponseRaw } from "@/lib/genrank/types";

function makeFixture(): GenRankQuestionResultsResponseRaw {
  return {
    question: {
      id: "q-shop-1",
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
      { model_id: "openai/gpt-6-luna", name: "GPT-6 Luna", provider: "OpenAI", weight: 0.18 },
      { model_id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5", provider: "Anthropic", weight: 0.13 },
      { model_id: "google/gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", provider: "Google", weight: 0.12 },
      { model_id: "serpapi/google-ai-overview", name: "Google AI Overviews", provider: "Google", weight: 0.13 },
      { model_id: "serpapi/naver-ai-overview", name: "Naver AI Briefing", provider: "Naver", weight: 0.33 },
      { model_id: "serpapi/naver-ai-mode", name: "Naver AI Tab", provider: "Naver", weight: 0.11 },
    ],
    entities: [
      { id: "e-both", name: "모두추천치과" },
      { id: "e-naver", name: "네이버전용치과" },
      { id: "e-global", name: "해외전용치과" },
    ],
    responses: [],
    cells_4w: {
      from_week: "2026-12-06",
      to_week: "2026-12-27",
      cells: [
        { entity_id: "e-both", model_id: "openai/gpt-6-luna", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e-both", model_id: "serpapi/naver-ai-overview", trials: 4, mentions: 3, mean_rank: 2 },
        { entity_id: "e-naver", model_id: "serpapi/naver-ai-overview", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e-naver", model_id: "serpapi/naver-ai-mode", trials: 4, mentions: 3, mean_rank: 1 },
        { entity_id: "e-global", model_id: "anthropic/claude-haiku-5.5", trials: 4, mentions: 4, mean_rank: 1 },
        { entity_id: "e-global", model_id: "google/gemini-3.5-flash-lite", trials: 4, mentions: 3, mean_rank: 2 },
      ],
    },
  };
}

describe("shop exposure analyzer", () => {
  const diagnosis = adaptRegionalQuestionToDiagnosis(makeFixture(), {
    industryName: "치과",
  });

  it("returns idle district headline when query is empty or shorter than 2 chars", () => {
    const empty = evaluateShopExposure(diagnosis, "");
    expect(empty.status).toBe("idle");
    expect(empty.matchedEntity).toBeNull();
    expect(empty.globalTotal).toBe(4);
    expect(empty.domesticTotal).toBe(2);
    expect(empty.headlineKo).toContain("서울 강남구 치과");
  });

  it("detects Naver-only shop exposure accurately", () => {
    const res = evaluateShopExposure(diagnosis, "네이버전용치과");
    expect(res.status).toBe("found");
    expect(res.matchedEntity?.name).toBe("네이버전용치과");
    expect(res.globalMentioned).toBe(0);
    expect(res.globalBestRank).toBeNull();
    expect(res.domesticMentioned).toBe(2);
    expect(res.domesticBestRank).toBe(1);
    expect(res.headlineKo).toContain("네이버 AI에서만 추천");
  });

  it("detects Global-only and Both-group shop exposures accurately", () => {
    const globalOnly = evaluateShopExposure(diagnosis, "해외전용");
    expect(globalOnly.status).toBe("found");
    expect(globalOnly.globalMentioned).toBe(2);
    expect(globalOnly.globalBestRank).toBe(1);
    expect(globalOnly.domesticMentioned).toBe(0);
    expect(globalOnly.headlineKo).toContain("해외 AI에서만 추천");

    const both = evaluateShopExposure(diagnosis, "모두추천치과");
    expect(both.status).toBe("found");
    expect(both.globalMentioned).toBe(1);
    expect(both.domesticMentioned).toBe(1);
    expect(both.headlineKo).toContain("모두에서 추천");
  });

  it("returns friendly not_found verdict when shop is not in top rankings", () => {
    const missing = evaluateShopExposure(diagnosis, "없는동네치과");
    expect(missing.status).toBe("not_found");
    expect(missing.matchedEntity).toBeNull();
    expect(missing.matchedIds).toEqual([]);
    expect(missing.headlineKo).toContain("상위 추천 목록에 나오지 않아요");
  });
});
