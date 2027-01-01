import { NextRequest, NextResponse } from "next/server";
import { adaptRegionalQuestionToOverviewItem } from "@/lib/genrank/adapter";
import {
  getCachedBulkRegionalQuestions,
  getCachedRegionalMeta,
} from "@/lib/genrank/cache";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import type {
  FeaturedIndustryMeta,
  KoreaRegionMeta,
  OverviewApiResponse,
  RegionOverviewItem,
} from "@/lib/genrank/types";
import {
  DEFAULT_INDUSTRY_KEY,
  getFeaturedIndustry,
  resolveRegionMeta,
  selectRepresentativeRegions,
} from "@/lib/geo/korea-regions";

export const dynamic = "force-dynamic";

const MAX_OVERVIEW_REGIONS = 15;
const LOW_LIMIT_KEY_DEFAULT_REGIONS = 8;

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawIndustry = (
      searchParams.get("industry") ?? DEFAULT_INDUSTRY_KEY
    )
      .trim()
      .toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawIndustry)) {
      return NextResponse.json(
        {
          error: "유효하지 않은 업종 키 형식입니다.",
          code: "INVALID_INDUSTRY",
          attribution: "Source: GenRank.com",
        },
        { status: 400 },
      );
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
      return NextResponse.json(
        {
          error: `요청한 업종(${rawIndustry})은 현재 지역 지수에서 지원되지 않습니다.`,
          code: "INVALID_INDUSTRY",
          attribution: "Source: GenRank.com",
        },
        { status: 400 },
      );
    }

    // Automatically scale default overview size when operating on a 100/day key
    const defaultLimit =
      metaBundle.quota.dailyLimit !== null && metaBundle.quota.dailyLimit <= 100
        ? LOW_LIMIT_KEY_DEFAULT_REGIONS
        : MAX_OVERVIEW_REGIONS;

    const rawLimit = searchParams.get("limit");
    const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : defaultLimit;
    const effectiveLimit = Number.isFinite(parsedLimit)
      ? Math.max(1, Math.min(MAX_OVERVIEW_REGIONS, parsedLimit))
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
      shortNameKo:
        featured?.shortNameKo ?? categoryRecord?.name_ko ?? rawIndustry,
      descriptionKo:
        featured?.descriptionKo ??
        `${categoryRecord?.name_ko ?? rawIndustry} 주요 분석 상권 AI 맹점 및 공략 기회 분석`,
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
      const regionMeta = regionSlug
        ? (regionMetaBySlug.get(regionSlug) ?? null)
        : null;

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

    const payload: OverviewApiResponse = {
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

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    return toSafeApiErrorResponse(error);
  }
}
