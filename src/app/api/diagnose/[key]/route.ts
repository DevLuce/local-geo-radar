import { NextRequest, NextResponse } from "next/server";
import {
  adaptRegionalQuestionToDiagnosis,
  parseDiagnosisKey,
} from "@/lib/genrank/adapter";
import {
  getCachedRegionalMeta,
  getCachedRegionalQuestion,
} from "@/lib/genrank/cache";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import type { DiagnoseApiResponse } from "@/lib/genrank/types";
import {
  FEATURED_INDUSTRIES,
  getKoreaRegionBySlug,
  resolveRegionMeta,
} from "@/lib/geo/korea-regions";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ key: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { key } = await context.params;
    const parsed = parseDiagnosisKey(decodeURIComponent(key));

    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "유효하지 않은 진단 키입니다. '{업종키}--{지역슬러그}' 형식(예: services-health-dental--seoul-gangnam)을 사용해 주세요.",
          code: "INVALID_DIAGNOSIS_KEY",
          attribution: "Source: GenRank.com",
        },
        { status: 400 },
      );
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

    const payload: DiagnoseApiResponse = {
      diagnosis,
      region: regionMeta,
      otherIndustriesInRegion,
      quota: questionBundle.quota,
      cacheStatus: questionBundle.cacheStatus,
      notice: questionBundle.notice ?? metaBundle.notice,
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
