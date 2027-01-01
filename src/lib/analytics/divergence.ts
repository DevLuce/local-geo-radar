import type {
  AiModelSurface,
  DivergenceLevel,
  DivergenceResult,
  ModelGroup,
  ModelRankingEntry,
  ModelRankingSnapshot,
} from "@/lib/genrank/types";

const DOMESTIC_MODEL_PATTERNS = [
  "naver",
  "네이버",
  "ai-briefing",
  "ai_briefing",
  "ai briefing",
  "ai-tab",
  "ai_tab",
  "ai tab",
  "clova",
  "hyperclova",
  "cue",
];

export function classifyModelGroup(
  surface: Pick<AiModelSurface, "modelId" | "name" | "provider" | "group">,
): ModelGroup {
  if (surface.group === "global" || surface.group === "domestic") {
    return surface.group;
  }

  const haystack = [surface.modelId, surface.name, surface.provider ?? ""]
    .join(" ")
    .toLowerCase();

  for (const pattern of DOMESTIC_MODEL_PATTERNS) {
    if (haystack.includes(pattern)) {
      return "domestic";
    }
  }

  return "global";
}

/**
 * Inverse rank weight defined in design doc 6.2:
 * w_r = 6 - r for ranks 1..5 (1st=5, 2nd=4, 3rd=3, 4th=2, 5th=1), 0 otherwise.
 */
export function rankInverseWeight(rank: number): number {
  if (!Number.isFinite(rank) || rank < 1 || rank > 5) {
    return 0;
  }
  return Math.max(0, 6 - Math.trunc(rank));
}

function entityKey(entry: Pick<ModelRankingEntry, "id" | "name">): string {
  const normalizedId = entry.id.trim();
  if (normalizedId.length > 0) {
    return normalizedId.toLowerCase();
  }
  return entry.name.trim().toLowerCase();
}

function extractTop5(entries: readonly ModelRankingEntry[]): ModelRankingEntry[] {
  const sorted = [...entries]
    .filter((entry) => Number.isFinite(entry.rank) && entry.rank >= 1)
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ko"));

  const seen = new Set<string>();
  const top5: ModelRankingEntry[] = [];

  for (const entry of sorted) {
    const key = entityKey(entry);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    top5.push({
      ...entry,
      rank: top5.length + 1,
    });
    if (top5.length === 5) {
      break;
    }
  }

  return top5;
}

function buildWeightMap(entries: readonly ModelRankingEntry[]): Map<string, number> {
  const top5 = extractTop5(entries);
  const weights = new Map<string, number>();

  for (const entry of top5) {
    const w = rankInverseWeight(entry.rank);
    if (w > 0) {
      weights.set(entityKey(entry), w);
    }
  }

  return weights;
}

export function computeWeightedJaccardDissimilarity(
  listA: readonly ModelRankingEntry[],
  listB: readonly ModelRankingEntry[],
): { similarity: number; divergenceScore: number } {
  const mapA = buildWeightMap(listA);
  const mapB = buildWeightMap(listB);

  const keys = new Set<string>([...mapA.keys(), ...mapB.keys()]);
  if (keys.size === 0) {
    return { similarity: 1, divergenceScore: 0 };
  }

  let minSum = 0;
  let maxSum = 0;

  for (const key of keys) {
    const wA = mapA.get(key) ?? 0;
    const wB = mapB.get(key) ?? 0;
    minSum += Math.min(wA, wB);
    maxSum += Math.max(wA, wB);
  }

  if (maxSum <= 0) {
    return { similarity: 1, divergenceScore: 0 };
  }

  const similarity = Math.max(0, Math.min(1, minSum / maxSum));
  const divergenceScore = Math.round((1 - similarity) * 100);

  return { similarity, divergenceScore };
}

export function aggregateGroupTop5(
  snapshots: readonly ModelRankingSnapshot[],
): ModelRankingEntry[] {
  const totals = new Map<
    string,
    {
      entry: ModelRankingEntry;
      weightedScore: number;
      bestRank: number;
    }
  >();

  for (const snapshot of snapshots) {
    const modelWeight =
      typeof snapshot.model.weight === "number" &&
      Number.isFinite(snapshot.model.weight) &&
      snapshot.model.weight > 0
        ? snapshot.model.weight
        : 1;

    const top5 = extractTop5(snapshot.rankings);
    for (const entry of top5) {
      const key = entityKey(entry);
      const contribution = rankInverseWeight(entry.rank) * modelWeight;
      const existing = totals.get(key);
      if (existing) {
        existing.weightedScore += contribution;
        existing.bestRank = Math.min(existing.bestRank, entry.rank);
      } else {
        totals.set(key, {
          entry,
          weightedScore: contribution,
          bestRank: entry.rank,
        });
      }
    }
  }

  return [...totals.values()]
    .sort(
      (a, b) =>
        b.weightedScore - a.weightedScore ||
        a.bestRank - b.bestRank ||
        a.entry.name.localeCompare(b.entry.name, "ko"),
    )
    .slice(0, 5)
    .map((item, idx) => ({
      ...item.entry,
      rank: idx + 1,
    }));
}

export function classifyDivergenceLevel(score: number): {
  level: DivergenceLevel;
  labelKo: string;
} {
  if (score >= 70) {
    return { level: "high", labelKo: "차이가 아주 큼" };
  }
  if (score >= 40) {
    return { level: "medium", labelKo: "차이가 있음" };
  }
  return { level: "low", labelKo: "추천이 비슷함" };
}

export interface CalculateDivergenceInput {
  modelSnapshots?: readonly ModelRankingSnapshot[];
  globalTop5?: readonly ModelRankingEntry[];
  domesticTop5?: readonly ModelRankingEntry[];
}

export function calculateDivergence(
  input: CalculateDivergenceInput,
): DivergenceResult {
  const snapshots = (input.modelSnapshots ?? []).filter(
    (s) => extractTop5(s.rankings).length > 0,
  );

  const globalSnapshots = snapshots.filter(
    (s) => classifyModelGroup(s.model) === "global",
  );
  const domesticSnapshots = snapshots.filter(
    (s) => classifyModelGroup(s.model) === "domestic",
  );

  const globalTop5 =
    input.globalTop5 && input.globalTop5.length > 0
      ? extractTop5(input.globalTop5)
      : aggregateGroupTop5(globalSnapshots);

  const domesticTop5 =
    input.domesticTop5 && input.domesticTop5.length > 0
      ? extractTop5(input.domesticTop5)
      : aggregateGroupTop5(domesticSnapshots);

  // Standard path: both global and domestic groups have rankings
  if (globalTop5.length > 0 && domesticTop5.length > 0) {
    const { similarity, divergenceScore } = computeWeightedJaccardDissimilarity(
      globalTop5,
      domesticTop5,
    );
    const { level, labelKo } = classifyDivergenceLevel(divergenceScore);

    return {
      score: divergenceScore,
      similarity: Number(similarity.toFixed(4)),
      level,
      labelKo,
      method: "group_weighted_jaccard",
      badgeText: null,
      globalTop5,
      domesticTop5,
      comparedModelCount:
        snapshots.length > 0 ? snapshots.length : 2,
    };
  }

  // Fallback path: one group is missing (e.g. no domestic Naver models)
  // Compute mean pairwise weighted Jaccard dissimilarity across all individual models.
  if (snapshots.length >= 2) {
    let similaritySum = 0;
    let pairCount = 0;

    for (let i = 0; i < snapshots.length; i += 1) {
      const snapA = snapshots[i];
      if (!snapA) continue;
      for (let j = i + 1; j < snapshots.length; j += 1) {
        const snapB = snapshots[j];
        if (!snapB) continue;
        const pair = computeWeightedJaccardDissimilarity(
          snapA.rankings,
          snapB.rankings,
        );
        similaritySum += pair.similarity;
        pairCount += 1;
      }
    }

    const meanSimilarity = pairCount > 0 ? similaritySum / pairCount : 1;
    const divergenceScore = Math.round((1 - meanSimilarity) * 100);
    const { level, labelKo } = classifyDivergenceLevel(divergenceScore);

    return {
      score: divergenceScore,
      similarity: Number(meanSimilarity.toFixed(4)),
      level,
      labelKo,
      method: "pairwise_model_fallback",
      badgeText: "전체 AI 모델 간 비교 기준",
      globalTop5,
      domesticTop5,
      comparedModelCount: snapshots.length,
    };
  }

  const { level, labelKo } = classifyDivergenceLevel(0);
  return {
    score: 0,
    similarity: 1,
    level,
    labelKo,
    method: "insufficient_models",
    badgeText: "AI 1곳 데이터만 있어 비교할 수 없어요",
    globalTop5,
    domesticTop5,
    comparedModelCount: snapshots.length,
  };
}
