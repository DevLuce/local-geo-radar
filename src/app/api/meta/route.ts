import { NextResponse } from "next/server";
import { getCachedRegionalMeta } from "@/lib/genrank/cache";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import type { MetaApiResponse } from "@/lib/genrank/types";
import {
  FEATURED_INDUSTRIES,
  resolveRegionMeta,
} from "@/lib/geo/korea-regions";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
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

    const payload: MetaApiResponse = {
      runId: completedRun?.id ?? null,
      weekStart: completedRun?.week_start ?? null,
      runStatus: completedRun?.status ?? null,
      methodologyVersion:
        (typeof runs.meta?.methodology_version === "string"
          ? runs.meta.methodology_version
          : null) ?? null,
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

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600",
      },
    });
  } catch (error) {
    return toSafeApiErrorResponse(error);
  }
}
