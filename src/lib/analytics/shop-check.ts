import { classifyModelGroup } from "@/lib/analytics/divergence";
import type { DiagnosisResult, RankedEntity } from "@/lib/genrank/types";

export interface ShopExposureSummary {
  status: "idle" | "found" | "not_found";
  query: string;
  matchedEntity: RankedEntity | null;
  matchedIds: string[];
  globalTotal: number;
  globalMentioned: number;
  globalBestRank: number | null;
  domesticTotal: number;
  domesticMentioned: number;
  domesticBestRank: number | null;
  headlineKo: string;
  detailKo: string;
}

function buildIdleVerdict(diagnosis: DiagnosisResult): {
  headlineKo: string;
  detailKo: string;
} {
  const regionLabel = diagnosis.regionName ?? diagnosis.regionSlug ?? "이 동네";
  const categoryLabel = diagnosis.categoryName;

  if (diagnosis.divergence.score >= 70) {
    return {
      headlineKo: `${regionLabel} ${categoryLabel}는 해외 AI와 네이버 AI 추천이 크게 달라요`,
      detailKo: `AI 추천 차이 ${diagnosis.divergence.score}점(${diagnosis.divergence.labelKo}) · 공략 기회 ${diagnosis.opportunity.score}점(${diagnosis.opportunity.grade}등급)이에요. 아래 1순위 실행 전략부터 확인해 보세요.`,
    };
  }
  if (diagnosis.divergence.score >= 40) {
    return {
      headlineKo: `${regionLabel} ${categoryLabel}는 해외 AI와 네이버 AI 추천에 차이가 있어요`,
      detailKo: `AI 추천 차이 ${diagnosis.divergence.score}점(${diagnosis.divergence.labelKo}) · 공략 기회 ${diagnosis.opportunity.score}점(${diagnosis.opportunity.grade}등급)이에요. 한쪽 AI만 관리하면 놓치는 손님이 생길 수 있어요.`,
    };
  }
  return {
    headlineKo: `${regionLabel} ${categoryLabel}는 해외 AI와 네이버 AI 추천이 비슷한 편이에요`,
    detailKo: `AI 추천 차이 ${diagnosis.divergence.score}점(${diagnosis.divergence.labelKo}) · 공략 기회 ${diagnosis.opportunity.score}점(${diagnosis.opportunity.grade}등급)이에요. 상위 참고 채널을 중심으로 노출을 관리해 보세요.`,
  };
}

/**
 * Pure real-data shop exposure analyzer.
 * Computes exact Global AI vs Naver AI mention counts and best ranks from
 * GenRank modelSnapshots without inventing any data.
 */
export function evaluateShopExposure(
  diagnosis: DiagnosisResult,
  rawQuery: string,
): ShopExposureSummary {
  const query = rawQuery.trim();
  const normalized = query.toLowerCase();

  const globalSnapshots = diagnosis.modelSnapshots.filter(
    (s) => classifyModelGroup(s.model) === "global",
  );
  const domesticSnapshots = diagnosis.modelSnapshots.filter(
    (s) => classifyModelGroup(s.model) === "domestic",
  );

  if (normalized.length < 2) {
    const idle = buildIdleVerdict(diagnosis);
    return {
      status: "idle",
      query,
      matchedEntity: null,
      matchedIds: [],
      globalTotal: globalSnapshots.length,
      globalMentioned: 0,
      globalBestRank: null,
      domesticTotal: domesticSnapshots.length,
      domesticMentioned: 0,
      domesticBestRank: null,
      headlineKo: idle.headlineKo,
      detailKo: idle.detailKo,
    };
  }

  // Prefer exact name match, then best-ranked substring match across all rankings
  const matches = diagnosis.rankings.filter((entity) =>
    entity.name.toLowerCase().includes(normalized),
  );
  const exactMatch =
    matches.find((entity) => entity.name.trim().toLowerCase() === normalized) ??
    null;
  const primary = exactMatch ?? matches[0] ?? null;

  if (!primary) {
    return {
      status: "not_found",
      query,
      matchedEntity: null,
      matchedIds: [],
      globalTotal: globalSnapshots.length,
      globalMentioned: 0,
      globalBestRank: null,
      domesticTotal: domesticSnapshots.length,
      domesticMentioned: 0,
      domesticBestRank: null,
      headlineKo: `"${query}"은(는) 아직 6개 AI의 상위 추천 목록에 나오지 않아요`,
      detailKo:
        "아직 AI가 참고할 만한 매장 정보가 부족한 상태예요. 오른쪽 1순위 실행 과제부터 차근차근 채워 나가면 추천 후보에 오르기 쉬워져요.",
    };
  }

  let globalMentioned = 0;
  let globalBestRank: number | null = null;
  for (const snap of globalSnapshots) {
    const hit = snap.rankings.find((r) => r.id === primary.id);
    if (hit) {
      globalMentioned += 1;
      globalBestRank =
        globalBestRank === null ? hit.rank : Math.min(globalBestRank, hit.rank);
    }
  }

  let domesticMentioned = 0;
  let domesticBestRank: number | null = null;
  for (const snap of domesticSnapshots) {
    const hit = snap.rankings.find((r) => r.id === primary.id);
    if (hit) {
      domesticMentioned += 1;
      domesticBestRank =
        domesticBestRank === null
          ? hit.rank
          : Math.min(domesticBestRank, hit.rank);
    }
  }

  let headlineKo: string;
  let detailKo: string;

  if (globalMentioned > 0 && domesticMentioned === 0) {
    headlineKo = `"${primary.name}"은(는) 해외 AI에서만 추천되고 네이버 AI에는 없어요`;
    detailKo = `ChatGPT·Gemini 등 해외 AI ${globalSnapshots.length}곳 중 ${globalMentioned}곳(최고 #${globalBestRank}위)에는 나오지만, 네이버 AI ${domesticSnapshots.length}곳에서는 아직 언급되지 않았어요.`;
  } else if (globalMentioned === 0 && domesticMentioned > 0) {
    headlineKo = `"${primary.name}"은(는) 네이버 AI에서만 추천되고 해외 AI에는 없어요`;
    detailKo = `네이버 AI ${domesticSnapshots.length}곳 중 ${domesticMentioned}곳(최고 #${domesticBestRank}위)에는 나오지만, ChatGPT·Gemini 등 해외 AI ${globalSnapshots.length}곳에서는 아직 언급되지 않았어요.`;
  } else if (globalMentioned > 0 && domesticMentioned > 0) {
    headlineKo = `"${primary.name}"은(는) 해외 AI와 네이버 AI 모두에서 추천되고 있어요`;
    detailKo = `전체 #${primary.rank}위 · 해외 AI ${globalSnapshots.length}곳 중 ${globalMentioned}곳(최고 #${globalBestRank}위), 네이버 AI ${domesticSnapshots.length}곳 중 ${domesticMentioned}곳(최고 #${domesticBestRank}위)에 노출됐어요.`;
  } else {
    headlineKo = `"${primary.name}"이(가) 전체 추천 목록 #${primary.rank}위에서 확인됐어요`;
    detailKo =
      "세부 모델별 순위표에서 어떤 AI가 추천했는지 함께 확인해 보세요.";
  }

  return {
    status: "found",
    query,
    matchedEntity: primary,
    matchedIds: matches.map((m) => m.id),
    globalTotal: globalSnapshots.length,
    globalMentioned,
    globalBestRank,
    domesticTotal: domesticSnapshots.length,
    domesticMentioned,
    domesticBestRank,
    headlineKo,
    detailKo,
  };
}
