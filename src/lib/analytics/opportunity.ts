import type {
  CiOverlapMethod,
  ConfidenceInterval,
  ModelRankingSnapshot,
  OpportunityGrade,
  OpportunityResult,
  RankedEntity,
  VolatilityMethod,
} from "@/lib/genrank/types";

export const OPPORTUNITY_WEIGHTS = {
  ciOverlap: 0.4,
  volatility: 0.35,
  fragmentation: 0.25,
} as const;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

export function getOpportunityGrade(score: number): OpportunityGrade {
  if (score >= 80) return "S";
  if (score >= 60) return "A";
  if (score >= 40) return "B";
  return "C";
}

function isValidCi(ci: ConfidenceInterval | null | undefined): ci is ConfidenceInterval {
  return (
    ci !== null &&
    ci !== undefined &&
    Number.isFinite(ci.lower) &&
    Number.isFinite(ci.upper) &&
    ci.upper >= ci.lower
  );
}

function extractRatePct(entity: RankedEntity | undefined, totalScore: number): number {
  if (!entity) return 0;
  if (typeof entity.inclusionRatePct === "number" && Number.isFinite(entity.inclusionRatePct)) {
    return clamp(entity.inclusionRatePct, 0, 100);
  }
  if (typeof entity.share === "number" && Number.isFinite(entity.share)) {
    return clamp(entity.share * 100, 0, 100);
  }
  if (typeof entity.score === "number" && Number.isFinite(entity.score) && totalScore > 0) {
    return clamp((entity.score / totalScore) * 100, 0, 100);
  }
  return 0;
}

function intervalOverlapRatio(a: ConfidenceInterval, b: ConfidenceInterval): number {
  // If challenger's upper bound does not exceed leader's lower bound, leader is statistically clear.
  if (b.upper <= a.lower) {
    return 0;
  }

  const intersectionStart = Math.max(a.lower, b.lower);
  const intersectionEnd = Math.min(a.upper, b.upper);
  const unionStart = Math.min(a.lower, b.lower);
  const unionEnd = Math.max(a.upper, b.upper);
  const unionLength = unionEnd - unionStart;

  if (unionLength <= 0) {
    return a.lower === b.lower && a.upper === b.upper ? 1 : 0;
  }

  const overlapLength = Math.max(0, intersectionEnd - intersectionStart);
  return clamp(overlapLength / unionLength, 0, 1);
}

export function calculateCiOverlapScore(
  rankings: readonly RankedEntity[],
): { score: number; method: CiOverlapMethod } {
  const sorted = [...rankings].sort((a, b) => a.rank - b.rank);
  const leader = sorted[0];
  if (!leader) {
    return { score: 0, method: "rate_gap_fallback" };
  }

  const challengers = sorted.slice(1, 3);
  const challengersWithCi = challengers.filter((c) => isValidCi(c.ci95));

  if (isValidCi(leader.ci95) && challengersWithCi.length > 0) {
    let maxRatio = 0;
    for (const challenger of challengersWithCi) {
      if (isValidCi(challenger.ci95)) {
        maxRatio = Math.max(maxRatio, intervalOverlapRatio(leader.ci95, challenger.ci95));
      }
    }
    return {
      score: Math.round(clamp(maxRatio * 100, 0, 100)),
      method: "ci95_overlap",
    };
  }

  const totalScore = sorted.reduce(
    (sum, item) =>
      sum + (typeof item.score === "number" && Number.isFinite(item.score) && item.score > 0 ? item.score : 0),
    0,
  );
  const rate1 = extractRatePct(leader, totalScore);
  const rate2 = extractRatePct(sorted[1], totalScore);

  const fallbackScore = clamp(100 - (rate1 - rate2) * 3, 0, 100);
  return {
    score: Math.round(fallbackScore),
    method: "rate_gap_fallback",
  };
}

export function calculateLeaderDispersionScore(
  modelSnapshots: readonly ModelRankingSnapshot[],
): number {
  const leaders: string[] = [];

  for (const snapshot of modelSnapshots) {
    const sorted = [...snapshot.rankings]
      .filter((r) => Number.isFinite(r.rank) && r.rank >= 1)
      .sort((a, b) => a.rank - b.rank);
    const first = sorted[0];
    if (!first) continue;
    const key = first.id.trim().toLowerCase() || first.name.trim().toLowerCase();
    if (key) {
      leaders.push(key);
    }
  }

  const modelCount = leaders.length;
  if (modelCount <= 1) {
    return 0;
  }

  const counts = new Map<string, number>();
  let maxFreq = 0;
  for (const key of leaders) {
    const next = (counts.get(key) ?? 0) + 1;
    counts.set(key, next);
    if (next > maxFreq) {
      maxFreq = next;
    }
  }

  return Math.round(clamp(((modelCount - maxFreq) / (modelCount - 1)) * 100, 0, 100));
}

export function calculateVolatilityScore(input: {
  rankings: readonly RankedEntity[];
  modelSnapshots?: readonly ModelRankingSnapshot[];
}): { score: number; method: VolatilityMethod } {
  const snapshots = input.modelSnapshots ?? [];
  const validSnapshotCount = snapshots.filter((s) => s.rankings.length > 0).length;
  const leaderDispersionScore = calculateLeaderDispersionScore(snapshots);

  const sorted = [...input.rankings].sort((a, b) => a.rank - b.rank);
  const topWithDelta = sorted
    .slice(0, 5)
    .map((entity) => {
      if (typeof entity.rankDelta === "number" && Number.isFinite(entity.rankDelta)) {
        return Math.abs(entity.rankDelta);
      }
      if (
        typeof entity.previousRank === "number" &&
        Number.isFinite(entity.previousRank)
      ) {
        return Math.abs(entity.previousRank - entity.rank);
      }
      return null;
    })
    .filter((delta): delta is number => delta !== null);

  if (topWithDelta.length > 0) {
    const avgAbsDelta =
      topWithDelta.reduce((sum, delta) => sum + delta, 0) / topWithDelta.length;
    // Average rank shift of 4+ positions across top 5 normalizes to 100.
    const rankDeltaScore = clamp(avgAbsDelta * 25, 0, 100);

    const combined =
      validSnapshotCount >= 2
        ? rankDeltaScore * 0.5 + leaderDispersionScore * 0.5
        : rankDeltaScore;

    return {
      score: Math.round(clamp(combined, 0, 100)),
      method: "rank_delta_and_dispersion",
    };
  }

  return {
    score: leaderDispersionScore,
    method: "model_leader_dispersion_only",
  };
}

export function calculateFragmentationScore(input: {
  top3Share?: number;
  rankings?: readonly RankedEntity[];
}): number {
  let top3Share: number;

  if (typeof input.top3Share === "number" && Number.isFinite(input.top3Share)) {
    top3Share = clamp(input.top3Share, 0, 1);
  } else {
    const sorted = [...(input.rankings ?? [])].sort((a, b) => a.rank - b.rank);
    if (sorted.length === 0) {
      return 0;
    }

    const hasExplicitShares = sorted.some(
      (item) => typeof item.share === "number" && Number.isFinite(item.share),
    );
    if (hasExplicitShares) {
      const sumTop3 = sorted
        .slice(0, 3)
        .reduce((acc, item) => acc + Math.max(0, item.share ?? 0), 0);
      top3Share = clamp(sumTop3, 0, 1);
    } else {
      const values = sorted.map((item) => {
        if (typeof item.score === "number" && Number.isFinite(item.score) && item.score > 0) {
          return item.score;
        }
        if (
          typeof item.inclusionRatePct === "number" &&
          Number.isFinite(item.inclusionRatePct) &&
          item.inclusionRatePct > 0
        ) {
          return item.inclusionRatePct;
        }
        return 0;
      });
      const total = values.reduce((acc, v) => acc + v, 0);
      if (total <= 0) {
        return 0;
      }
      const top3Sum = values.slice(0, 3).reduce((acc, v) => acc + v, 0);
      top3Share = clamp(top3Sum / total, 0, 1);
    }
  }

  return Math.round(clamp((1 - top3Share) * 120, 0, 100));
}

export interface CalculateOpportunityInput {
  rankings: readonly RankedEntity[];
  modelSnapshots?: readonly ModelRankingSnapshot[];
  /** Optional explicit top-3 cumulative share ratio (0..1). */
  top3Share?: number;
}

export function calculateOpportunity(
  input: CalculateOpportunityInput,
): OpportunityResult {
  const ciResult = calculateCiOverlapScore(input.rankings);
  const volatilityResult = calculateVolatilityScore({
    rankings: input.rankings,
    modelSnapshots: input.modelSnapshots,
  });
  const fragmentationScore = calculateFragmentationScore({
    top3Share: input.top3Share,
    rankings: input.rankings,
  });

  const weightedScore = Math.round(
    clamp(
      ciResult.score * OPPORTUNITY_WEIGHTS.ciOverlap +
        volatilityResult.score * OPPORTUNITY_WEIGHTS.volatility +
        fragmentationScore * OPPORTUNITY_WEIGHTS.fragmentation,
      0,
      100,
    ),
  );

  const notes: string[] = [];
  if (ciResult.method === "ci95_overlap") {
    notes.push("선두 경합도: 95% 신뢰구간 겹침 비율 기준(가중치 40%)");
  } else {
    notes.push(
      "선두 경합도: 95% 신뢰구간 미제공 폴백 수식 clamp(100 - (rate1 - rate2) * 3, 0, 100) 적용(가중치 40%)",
    );
  }

  if (volatilityResult.method === "rank_delta_and_dispersion") {
    notes.push("변동·분산도: 전주 대비 순위 변동 절대값 + AI 모델별 1위 분산도 결합(가중치 35%)");
  } else {
    notes.push("변동·분산도: 전주 대비 델타 미제공으로 AI 모델별 1위 분산도 단독 기준 적용(가중치 35%)");
  }

  notes.push("비독점도: 상위 3개 점유율 기반 clamp((1 - top3Share) * 120, 0, 100) 적용(가중치 25%)");

  return {
    score: weightedScore,
    grade: getOpportunityGrade(weightedScore),
    components: {
      ciOverlapScore: ciResult.score,
      volatilityScore: volatilityResult.score,
      fragmentationScore,
    },
    formulaMeta: {
      ciOverlapMethod: ciResult.method,
      volatilityMethod: volatilityResult.method,
      fragmentationMethod: "top3_share_ratio",
      notes,
    },
  };
}
