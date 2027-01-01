import {
  aggregateCitations,
  classifyCitationDomain,
  normalizeDomain,
} from "@/lib/analytics/citations";
import {
  calculateDivergence,
  classifyModelGroup,
} from "@/lib/analytics/divergence";
import { calculateOpportunity } from "@/lib/analytics/opportunity";
import { generatePrescriptions } from "@/lib/analytics/prescriptions";
import { getFeaturedIndustry, getKoreaRegionBySlug } from "@/lib/geo/korea-regions";
import type {
  AiModelSurface,
  CitationEntry,
  CitedUrlSummary,
  DiagnosisResult,
  GenRankQuestionResultsResponseRaw,
  KoreaRegionMeta,
  ModelRankingEntry,
  ModelRankingSnapshot,
  PrescriptionMode,
  RankedEntity,
  RegionOverviewItem,
  RepresentativeQuestion,
} from "@/lib/genrank/types";

const SLUG_SEGMENT_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ParsedDiagnosisKey {
  diagnosisKey: string;
  industryKey: string;
  regionSlug: string;
}

/**
 * Parses and validates a regional diagnosis key of the form `{leaf}--{region}`
 * (e.g. `services-health-dental--seoul-gangnam`).
 */
export function parseDiagnosisKey(rawKey: string): ParsedDiagnosisKey | null {
  const normalized = rawKey.trim().toLowerCase();
  const separatorIdx = normalized.indexOf("--");
  if (separatorIdx <= 0) {
    return null;
  }

  // Reject extra `--` separators or path-like characters
  if (normalized.indexOf("--", separatorIdx + 2) !== -1) {
    return null;
  }

  const industryKey = normalized.slice(0, separatorIdx);
  const regionSlug = normalized.slice(separatorIdx + 2);

  if (
    !SLUG_SEGMENT_PATTERN.test(industryKey) ||
    !SLUG_SEGMENT_PATTERN.test(regionSlug)
  ) {
    return null;
  }

  return {
    diagnosisKey: `${industryKey}--${regionSlug}`,
    industryKey,
    regionSlug,
  };
}

function buildEntityDirectory(
  raw: GenRankQuestionResultsResponseRaw,
): Map<string, { id: string; slug?: string; name: string }> {
  const map = new Map<string, { id: string; slug?: string; name: string }>();

  for (const entity of raw.entities ?? []) {
    if (entity.id) {
      map.set(entity.id, {
        id: entity.id,
        slug: entity.slug,
        name: entity.name,
      });
    }
  }

  for (const response of raw.responses ?? []) {
    for (const entity of response.entities ?? []) {
      if (entity.id && !map.has(entity.id)) {
        map.set(entity.id, {
          id: entity.id,
          slug: entity.slug,
          name: entity.name,
        });
      }
    }
  }

  return map;
}

function buildModelSnapshots(
  raw: GenRankQuestionResultsResponseRaw,
  entityDir: Map<string, { id: string; slug?: string; name: string }>,
): {
  surfaces: AiModelSurface[];
  snapshots: ModelRankingSnapshot[];
} {
  const surfaceMap = new Map<string, AiModelSurface>();

  for (const model of raw.models ?? []) {
    const surface: AiModelSurface = {
      modelId: model.model_id,
      name: model.name,
      provider: model.provider,
      weight: model.weight,
      collection:
        model.collection === "serp" || model.collection === "api"
          ? model.collection
          : undefined,
      group: classifyModelGroup({
        modelId: model.model_id,
        name: model.name,
        provider: model.provider,
      }),
    };
    surfaceMap.set(model.model_id, surface);
  }

  for (const response of raw.responses ?? []) {
    if (!surfaceMap.has(response.model_id)) {
      surfaceMap.set(response.model_id, {
        modelId: response.model_id,
        name: response.model_id,
        group: classifyModelGroup({
          modelId: response.model_id,
          name: response.model_id,
        }),
      });
    }
  }

  const cellsByModel = new Map<
    string,
    Array<{
      entityId: string;
      mentions: number;
      trials: number;
      meanRank: number | null;
    }>
  >();

  for (const cell of raw.cells_4w?.cells ?? []) {
    if (cell.mentions <= 0 || cell.trials <= 0) continue;
    const list = cellsByModel.get(cell.model_id) ?? [];
    list.push({
      entityId: cell.entity_id,
      mentions: cell.mentions,
      trials: cell.trials,
      meanRank: cell.mean_rank,
    });
    cellsByModel.set(cell.model_id, list);
  }

  const responseByModel = new Map(
    (raw.responses ?? []).map((resp) => [resp.model_id, resp]),
  );

  const surfaces = [...surfaceMap.values()];
  const snapshots: ModelRankingSnapshot[] = surfaces.map((surface) => {
    const modelCells = cellsByModel.get(surface.modelId) ?? [];
    const response = responseByModel.get(surface.modelId);
    const currentWeekRankById = new Map<string, number>();
    for (const ent of response?.entities ?? []) {
      currentWeekRankById.set(ent.id, ent.rank);
    }

    let rankings: ModelRankingEntry[] = [];

    if (modelCells.length > 0) {
      rankings = modelCells
        .map((cell) => {
          const info = entityDir.get(cell.entityId);
          const ratePct = Number(((cell.mentions / cell.trials) * 100).toFixed(1));
          return {
            id: cell.entityId,
            slug: info?.slug,
            name: info?.name ?? cell.entityId,
            mentions: cell.mentions,
            trials: cell.trials,
            inclusionRatePct: ratePct,
            sortMeanRank: cell.meanRank ?? 999,
            sortCurrentRank: currentWeekRankById.get(cell.entityId) ?? 999,
          };
        })
        .sort(
          (a, b) =>
            b.inclusionRatePct - a.inclusionRatePct ||
            a.sortMeanRank - b.sortMeanRank ||
            a.sortCurrentRank - b.sortCurrentRank ||
            a.name.localeCompare(b.name, "ko"),
        )
        .map((item, idx) => ({
          id: item.id,
          slug: item.slug,
          name: item.name,
          rank: idx + 1,
          mentions: item.mentions,
          trials: item.trials,
          inclusionRatePct: item.inclusionRatePct,
        }));
    } else if (response && response.entities.length > 0) {
      rankings = [...response.entities]
        .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ko"))
        .map((ent, idx) => ({
          id: ent.id,
          slug: ent.slug,
          name: ent.name,
          rank: idx + 1,
          mentions: 1,
          trials: 1,
          inclusionRatePct: 100,
        }));
    }

    return {
      model: surface,
      rankings,
    };
  });

  return { surfaces, snapshots };
}

function buildOverallRankings(
  raw: GenRankQuestionResultsResponseRaw,
  surfaces: readonly AiModelSurface[],
  snapshots: readonly ModelRankingSnapshot[],
  entityDir: Map<string, { id: string; slug?: string; name: string }>,
): RankedEntity[] {
  const weightByModel = new Map<string, number>();
  let totalPanelWeight = 0;

  for (const surface of surfaces) {
    const w =
      typeof surface.weight === "number" &&
      Number.isFinite(surface.weight) &&
      surface.weight > 0
        ? surface.weight
        : 1;
    weightByModel.set(surface.modelId, w);
    totalPanelWeight += w;
  }

  const cells = raw.cells_4w?.cells ?? [];
  const entityScores = new Map<
    string,
    {
      id: string;
      slug?: string;
      name: string;
      weightedInclusion: number;
      weightedRankPoints: number;
    }
  >();

  if (cells.length > 0 && totalPanelWeight > 0) {
    for (const cell of cells) {
      if (cell.mentions <= 0 || cell.trials <= 0) continue;
      const modelWeight = weightByModel.get(cell.model_id) ?? 1;
      const rate = cell.mentions / cell.trials;
      const rankBonus =
        cell.mean_rank !== null && cell.mean_rank > 0
          ? 1 / (1 + (cell.mean_rank - 1) * 0.25)
          : 0.5;
      const info = entityDir.get(cell.entity_id);
      const current = entityScores.get(cell.entity_id) ?? {
        id: cell.entity_id,
        slug: info?.slug,
        name: info?.name ?? cell.entity_id,
        weightedInclusion: 0,
        weightedRankPoints: 0,
      };
      current.weightedInclusion += modelWeight * rate;
      current.weightedRankPoints += modelWeight * rate * rankBonus;
      entityScores.set(cell.entity_id, current);
    }
  } else {
    // Fallback when cells_4w is absent: aggregate directly from modelSnapshots
    for (const snapshot of snapshots) {
      const modelWeight = weightByModel.get(snapshot.model.modelId) ?? 1;
      for (const entry of snapshot.rankings) {
        const rankBonus = 1 / (1 + (entry.rank - 1) * 0.25);
        const current = entityScores.get(entry.id) ?? {
          id: entry.id,
          slug: entry.slug,
          name: entry.name,
          weightedInclusion: 0,
          weightedRankPoints: 0,
        };
        current.weightedInclusion += modelWeight;
        current.weightedRankPoints += modelWeight * rankBonus;
        entityScores.set(entry.id, current);
      }
    }
  }

  const sorted = [...entityScores.values()].sort(
    (a, b) =>
      b.weightedInclusion - a.weightedInclusion ||
      b.weightedRankPoints - a.weightedRankPoints ||
      a.name.localeCompare(b.name, "ko"),
  );

  const totalScoreSum = sorted.reduce(
    (sum, item) => sum + item.weightedRankPoints,
    0,
  );

  return sorted.map((item, idx) => {
    const inclusionRatePct =
      totalPanelWeight > 0
        ? Number(((item.weightedInclusion / totalPanelWeight) * 100).toFixed(1))
        : 0;
    const share =
      totalScoreSum > 0
        ? Number((item.weightedRankPoints / totalScoreSum).toFixed(4))
        : 0;

    return {
      id: item.id,
      slug: item.slug,
      name: item.name,
      rank: idx + 1,
      score: Number((item.weightedRankPoints * 100).toFixed(2)),
      inclusionRatePct,
      share,
      ci95: null,
      previousRank: null,
      rankDelta: null,
    };
  });
}

function extractCitationsFromResponses(raw: GenRankQuestionResultsResponseRaw): {
  entries: CitationEntry[];
  topCitedUrls: CitedUrlSummary[];
} {
  const domainCounts = new Map<string, { count: number; apiType?: string }>();
  const urlCounts = new Map<
    string,
    { url: string; domain: string; title: string; count: number; apiType?: string }
  >();

  for (const response of raw.responses ?? []) {
    // Count distinct domains per model response so one verbose answer doesn't distort share
    const seenDomainsInResponse = new Set<string>();
    const seenUrlsInResponse = new Set<string>();

    for (const citation of response.citations ?? []) {
      const domain = normalizeDomain(citation.domain || citation.url || "");
      if (!domain) continue;

      if (!seenDomainsInResponse.has(domain)) {
        seenDomainsInResponse.add(domain);
        const existing = domainCounts.get(domain);
        if (existing) {
          existing.count += 1;
        } else {
          domainCounts.set(domain, {
            count: 1,
            apiType: citation.type ?? undefined,
          });
        }
      }

      const trimmedUrl = (citation.url ?? "").trim();
      if (trimmedUrl && !seenUrlsInResponse.has(trimmedUrl)) {
        seenUrlsInResponse.add(trimmedUrl);
        const existingUrl = urlCounts.get(trimmedUrl);
        if (existingUrl) {
          existingUrl.count += 1;
        } else {
          urlCounts.set(trimmedUrl, {
            url: trimmedUrl,
            domain,
            title: (citation.title ?? "").trim() || domain,
            count: 1,
            apiType: citation.type ?? undefined,
          });
        }
      }
    }
  }

  const entries: CitationEntry[] = [...domainCounts.entries()].map(
    ([domain, info]) => ({
      domain,
      count: info.count,
      apiType: info.apiType,
    }),
  );

  const topCitedUrls: CitedUrlSummary[] = [...urlCounts.values()]
    .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url))
    .slice(0, 12)
    .map((item) => ({
      url: item.url,
      domain: item.domain,
      title: item.title,
      count: item.count,
      channel: classifyCitationDomain(item.domain, item.apiType),
    }));

  return { entries, topCitedUrls };
}

export interface AdaptRegionalOptions {
  industryKey?: string;
  industryName?: string;
  regionMeta?: KoreaRegionMeta | null;
  runId?: string;
  mode?: PrescriptionMode;
}

export function adaptRegionalQuestionToDiagnosis(
  raw: GenRankQuestionResultsResponseRaw,
  options: AdaptRegionalOptions = {},
): DiagnosisResult {
  const parsed = parseDiagnosisKey(raw.question.slug);
  const industryKey =
    options.industryKey ??
    parsed?.industryKey ??
    raw.question.categories?.[0] ??
    raw.question.slug;
  const regionSlug = options.regionMeta?.slug ?? parsed?.regionSlug ?? null;
  const knownRegion =
    options.regionMeta ?? (regionSlug ? getKoreaRegionBySlug(regionSlug) : null);
  const featuredIndustry = getFeaturedIndustry(industryKey);
  const categoryName =
    options.industryName ?? featuredIndustry?.nameKo ?? industryKey;
  const regionName = knownRegion?.nameKo ?? regionSlug;
  const mode: PrescriptionMode = options.mode ?? "local";

  const entityDir = buildEntityDirectory(raw);
  const { surfaces, snapshots } = buildModelSnapshots(raw, entityDir);
  const rankings = buildOverallRankings(raw, surfaces, snapshots, entityDir);

  const divergence = calculateDivergence({ modelSnapshots: snapshots });
  const opportunity = calculateOpportunity({
    rankings,
    modelSnapshots: snapshots,
  });

  const { entries: citationEntries, topCitedUrls } =
    extractCitationsFromResponses(raw);
  const citations = aggregateCitations(citationEntries);

  const questions: RepresentativeQuestion[] = raw.question.text
    ? [
        {
          slug: raw.question.slug,
          text: raw.question.text,
          intent: raw.question.intent,
          regionId: raw.question.region_id ?? knownRegion?.id ?? null,
        },
      ]
    : [];

  const prescriptions = generatePrescriptions({
    mode,
    categoryName,
    regionName,
    divergence,
    opportunity,
    citations,
    questions,
  });

  const formulaNotes: string[] = [
    divergence.badgeText
      ? `AI 맹점 지수: ${divergence.badgeText} (비교 모델 ${divergence.comparedModelCount}개)`
      : `AI 맹점 지수: 해외 AI 그룹 vs 국내(네이버) AI 그룹 상위 5개 가중 Jaccard 비유사도 (비교 모델 ${divergence.comparedModelCount}개)`,
    ...opportunity.formulaMeta.notes,
  ];

  return {
    diagnosisKey: raw.question.slug,
    categoryKey: industryKey,
    categoryName,
    regionId: raw.question.region_id ?? knownRegion?.id ?? null,
    regionSlug,
    regionName,
    mode,
    runId: options.runId ?? raw.week_start,
    weekStart: raw.week_start,
    windowFromWeek: raw.cells_4w?.from_week ?? null,
    windowToWeek: raw.cells_4w?.to_week ?? null,
    methodologyVersion: raw.methodology_version,
    questionText: raw.question.text,
    rankings,
    modelSnapshots: snapshots,
    divergence,
    opportunity,
    citations,
    topCitedUrls,
    questions,
    prescriptions,
    formulaNotes,
  };
}

export function adaptRegionalQuestionToOverviewItem(
  raw: GenRankQuestionResultsResponseRaw,
  options: AdaptRegionalOptions = {},
): RegionOverviewItem | null {
  const diagnosis = adaptRegionalQuestionToDiagnosis(raw, options);
  const regionMeta =
    options.regionMeta ??
    (diagnosis.regionSlug ? getKoreaRegionBySlug(diagnosis.regionSlug) : null);

  if (!regionMeta) {
    return null;
  }

  const topChannel = diagnosis.citations.topChannels[0] ?? null;

  return {
    diagnosisKey: diagnosis.diagnosisKey ?? raw.question.slug,
    industryKey: diagnosis.categoryKey,
    industryName: diagnosis.categoryName,
    regionSlug: regionMeta.slug,
    regionId: diagnosis.regionId ?? regionMeta.id,
    regionName: regionMeta.nameKo,
    shortRegionName: regionMeta.shortNameKo,
    macroRegion: regionMeta.macroRegion,
    macroRegionLabelKo: regionMeta.macroRegionLabelKo,
    provinceCode: regionMeta.provinceCode,
    lat: regionMeta.lat,
    lng: regionMeta.lng,
    x: regionMeta.x,
    y: regionMeta.y,
    weekStart: diagnosis.weekStart,
    divergenceScore: diagnosis.divergence.score,
    divergenceLevel: diagnosis.divergence.level,
    divergenceLabelKo: diagnosis.divergence.labelKo,
    opportunityScore: diagnosis.opportunity.score,
    opportunityGrade: diagnosis.opportunity.grade,
    globalLeader: diagnosis.divergence.globalTop5[0]?.name ?? null,
    domesticLeader: diagnosis.divergence.domesticTop5[0]?.name ?? null,
    topCitationChannel: topChannel?.channel ?? null,
    topCitationChannelLabelKo: topChannel?.labelKo ?? null,
    topCitationSharePct: topChannel?.sharePct ?? 0,
    totalEntities: diagnosis.rankings.length,
  };
}
