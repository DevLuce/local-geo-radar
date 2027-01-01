import {
  adaptRegionalQuestionToDiagnosis,
  adaptRegionalQuestionToOverviewItem,
  parseDiagnosisKey,
} from "@/lib/genrank/adapter";
import {
  getCachedBulkRegionalQuestions,
  getCachedRegionalMeta,
  getCachedRegionalQuestion,
} from "@/lib/genrank/cache";
import { GenRankApiError } from "@/lib/genrank/client";
import type {
  DiagnoseApiResponse,
  FeaturedIndustryMeta,
  KoreaRegionMeta,
  MetaApiResponse,
  OverviewApiResponse,
  RegionOverviewItem,
} from "@/lib/genrank/types";
import {
  DEFAULT_INDUSTRY_KEY,
  FEATURED_INDUSTRIES,
  getFeaturedIndustry,
  getKoreaRegionBySlug,
  resolveRegionMeta,
  selectRepresentativeRegions,
} from "@/lib/geo/korea-regions";

export const MAX_OVERVIEW_REGIONS = 15;
export const LOW_LIMIT_KEY_DEFAULT_REGIONS = 8;

export async function getRegionalMetaPayload(): Promise<MetaApiResponse> {
  const bundle = await getCachedRegionalMeta();
  const { runs, regions, categories } = bundle.data;

  const completedRun =
    runs.runs.find((run) => run.status === "completed") ?? runs.runs[0] ?? null;

  const categoryNameByKey = new Map<string, string>();
  for (const category of categories.categories) {
    categoryNameByKey.set(category.key, category.name_ko || category.key);
  }

  const industryRegionCounts = new Map<string, number>();
  let totalRegionalPairs = 0;

  const mappedRegions = regions.regions
    .map((rawRegion) => {
      const publishedLeaves = (rawRegion.leaves ?? [])
        .filter((leaf) => leaf.published)
        .map((leaf) => leaf.key);

      if (publishedLeaves.length === 0) {
        return null;
      }

      totalRegionalPairs += publishedLeaves.length;
      for (const leafKey of publishedLeaves) {
        industryRegionCounts.set(
          leafKey,
          (industryRegionCounts.get(leafKey) ?? 0) + 1,
        );
      }

      const meta = resolveRegionMeta(rawRegion);
      return {
        ...meta,
        publishedLeafCount: publishedLeaves.length,
        availableLeaves: publishedLeaves,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.nameKo.localeCompare(b.nameKo, "ko"));

  const featuredIndustries = FEATURED_INDUSTRIES.map((industry) => ({
    ...industry,
    nameKo: categoryNameByKey.get(industry.key) ?? industry.nameKo,
    publishedRegionCount: industryRegionCounts.get(industry.key) ?? 0,
  })).filter((industry) => industry.publishedRegionCount > 0);

  const availableIndustries = [...industryRegionCounts.entries()]
    .map(([key, regionCount]) => ({
      key,
      nameKo: categoryNameByKey.get(key) ?? key,
      regionCount,
    }))
    .sort(
      (a, b) =>
        b.regionCount - a.regionCount || a.nameKo.localeCompare(b.nameKo, "ko"),
    );

  return {
    runId: completedRun?.id ?? null,
    weekStart: completedRun?.week_start ?? null,
    runStatus: completedRun?.status ?? null,
    methodologyVersion:
      typeof runs.meta?.methodology_version === "string"
        ? runs.meta.methodology_version
        : null,
    activeRegionCount: mappedRegions.length,
    totalRegionalPairs,
    featuredIndustries,
    availableIndustries,
    regions: mappedRegions,
    quota: bundle.quota,
    cacheStatus: bundle.cacheStatus,
    notice: bundle.notice,
    attribution: "Source: GenRank.com",
  };
}

export async function getOverviewPayload(params?: {
  industry?: string | null;
  limit?: number | null;
}): Promise<OverviewApiResponse> {
  const rawIndustry = (params?.industry ?? DEFAULT_INDUSTRY_KEY)
    .trim()
    .toLowerCase();

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawIndustry)) {
    throw new GenRankApiError({
      message:
        "선택한 업종 정보를 찾을 수 없어요. 상단 업종 탭이나 검색창에서 다시 골라 주세요.",
      status: 400,
      code: "INVALID_INDUSTRY",
    });
  }

  const metaBundle = await getCachedRegionalMeta();
  const { regions, categories, runs } = metaBundle.data;
  const completedRun =
    runs.runs.find((run) => run.status === "completed") ?? runs.runs[0] ?? null;

  const regionMetaBySlug = new Map<string, KoreaRegionMeta>();
  const availableRegionSlugs: string[] = [];

  for (const rawRegion of regions.regions) {
    const hasIndustry = (rawRegion.leaves ?? []).some(
      (leaf) => leaf.key === rawIndustry && leaf.published,
    );
    if (!hasIndustry) continue;

    const resolved = resolveRegionMeta(rawRegion);
    regionMetaBySlug.set(resolved.slug, resolved);
    availableRegionSlugs.push(resolved.slug);
  }

  if (availableRegionSlugs.length === 0) {
    throw new GenRankApiError({
      message:
        "선택한 업종은 아직 지역별 데이터가 없어요. 다른 업종이나 지역을 골라 보세요.",
      status: 400,
      code: "INVALID_INDUSTRY",
    });
  }

  const defaultLimit =
    metaBundle.quota.dailyLimit !== null && metaBundle.quota.dailyLimit <= 100
      ? LOW_LIMIT_KEY_DEFAULT_REGIONS
      : MAX_OVERVIEW_REGIONS;

  const effectiveLimit =
    typeof params?.limit === "number" && Number.isFinite(params.limit)
      ? Math.max(1, Math.min(MAX_OVERVIEW_REGIONS, Math.trunc(params.limit)))
      : defaultLimit;

  const selectedRegionSlugs = selectRepresentativeRegions(
    availableRegionSlugs,
    effectiveLimit,
  );
  const questionSlugs = selectedRegionSlugs.map(
    (regionSlug) => `${rawIndustry}--${regionSlug}`,
  );

  const bulkBundle = await getCachedBulkRegionalQuestions(questionSlugs);

  const categoryRecord = categories.categories.find((c) => c.key === rawIndustry);
  const featured = getFeaturedIndustry(rawIndustry);
  const industryMeta: FeaturedIndustryMeta = {
    key: rawIndustry,
    nameKo: categoryRecord?.name_ko ?? featured?.nameKo ?? rawIndustry,
    shortNameKo: featured?.shortNameKo ?? categoryRecord?.name_ko ?? rawIndustry,
    descriptionKo:
      featured?.descriptionKo ??
      `${categoryRecord?.name_ko ?? rawIndustry} 주요 상권 AI 추천 차이와 공략 기회 분석`,
    publishedRegionCount: availableRegionSlugs.length,
  };

  const items: RegionOverviewItem[] = [];
  let latestWeekStart: string | null = completedRun?.week_start ?? null;
  let methodologyVersion: string | null = null;

  for (const rawResult of bulkBundle.data.results ?? []) {
    const slug = rawResult.question.slug;
    const regionSlug = slug.startsWith(`${rawIndustry}--`)
      ? slug.slice(rawIndustry.length + 2)
      : null;
    const regionMeta = regionSlug ? (regionMetaBySlug.get(regionSlug) ?? null) : null;

    const item = adaptRegionalQuestionToOverviewItem(rawResult, {
      industryKey: rawIndustry,
      industryName: industryMeta.nameKo,
      regionMeta,
      runId: completedRun?.id ?? rawResult.week_start,
    });

    if (item) {
      items.push(item);
      if (!latestWeekStart || item.weekStart > latestWeekStart) {
        latestWeekStart = item.weekStart;
      }
      if (!methodologyVersion && rawResult.methodology_version) {
        methodologyVersion = rawResult.methodology_version;
      }
    }
  }

  const regionOrder = new Map<string, number>(
    selectedRegionSlugs.map((slug, idx) => [slug, idx]),
  );
  items.sort(
    (a, b) =>
      (regionOrder.get(a.regionSlug) ?? 999) -
        (regionOrder.get(b.regionSlug) ?? 999) ||
      a.regionName.localeCompare(b.regionName, "ko"),
  );

  const topDivergence = [...items]
    .sort(
      (a, b) =>
        b.divergenceScore - a.divergenceScore ||
        b.opportunityScore - a.opportunityScore ||
        a.regionName.localeCompare(b.regionName, "ko"),
    )
    .slice(0, 5);

  const topOpportunity = [...items]
    .sort(
      (a, b) =>
        b.opportunityScore - a.opportunityScore ||
        b.divergenceScore - a.divergenceScore ||
        a.regionName.localeCompare(b.regionName, "ko"),
    )
    .slice(0, 5);

  return {
    industry: industryMeta,
    weekStart: latestWeekStart,
    methodologyVersion,
    sampleSize: items.length,
    totalAvailableRegions: availableRegionSlugs.length,
    items,
    topDivergence,
    topOpportunity,
    quota: bulkBundle.quota,
    cacheStatus: bulkBundle.cacheStatus,
    notice: bulkBundle.notice ?? metaBundle.notice,
    attribution: "Source: GenRank.com",
  };
}

export async function getDiagnosePayload(
  rawKey: string,
): Promise<DiagnoseApiResponse> {
  const parsed = parseDiagnosisKey(decodeURIComponent(rawKey));

  if (!parsed) {
    throw new GenRankApiError({
      message:
        "요청하신 상권 주소를 찾을 수 없어요. 지도나 상단 검색창에서 원하는 동네와 업종을 다시 선택해 주세요.",
      status: 400,
      code: "INVALID_DIAGNOSIS_KEY",
    });
  }

  const [metaBundle, questionBundle] = await Promise.all([
    getCachedRegionalMeta(),
    getCachedRegionalQuestion(parsed.diagnosisKey, parsed.regionSlug),
  ]);

  const { regions, categories, runs } = metaBundle.data;
  const completedRun =
    runs.runs.find((run) => run.status === "completed") ?? runs.runs[0] ?? null;

  const categoryNameByKey = new Map<string, string>();
  for (const category of categories.categories) {
    categoryNameByKey.set(category.key, category.name_ko || category.key);
  }

  const rawRegion = regions.regions.find((r) => r.slug === parsed.regionSlug);
  const regionMeta = rawRegion
    ? resolveRegionMeta(rawRegion)
    : getKoreaRegionBySlug(parsed.regionSlug);

  const industryName =
    categoryNameByKey.get(parsed.industryKey) ?? parsed.industryKey;

  const diagnosis = adaptRegionalQuestionToDiagnosis(questionBundle.data, {
    industryKey: parsed.industryKey,
    industryName,
    regionMeta,
    runId: completedRun?.id ?? questionBundle.data.week_start,
    mode: "local",
  });

  const publishedLeavesInRegion = (rawRegion?.leaves ?? [])
    .filter((leaf) => leaf.published && leaf.key !== parsed.industryKey)
    .map((leaf) => leaf.key);

  const featuredOrder = new Map<string, number>(
    FEATURED_INDUSTRIES.map((ind, idx) => [ind.key, idx]),
  );

  const otherIndustriesInRegion = publishedLeavesInRegion
    .sort((a, b) => {
      const orderA = featuredOrder.get(a) ?? 999;
      const orderB = featuredOrder.get(b) ?? 999;
      return orderA - orderB || a.localeCompare(b);
    })
    .slice(0, 6)
    .map((leafKey) => ({
      key: leafKey,
      nameKo: categoryNameByKey.get(leafKey) ?? leafKey,
      diagnosisKey: `${leafKey}--${parsed.regionSlug}`,
    }));

  return {
    diagnosis,
    region: regionMeta,
    otherIndustriesInRegion,
    quota: questionBundle.quota,
    cacheStatus: questionBundle.cacheStatus,
    notice: questionBundle.notice ?? metaBundle.notice,
    attribution: "Source: GenRank.com",
  };
}
