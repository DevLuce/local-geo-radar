import Link from "next/link";
import { OverviewHubClient } from "@/components/OverviewHubClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GenRankApiError } from "@/lib/genrank/client";
import {
  getOverviewPayload,
  getRegionalMetaPayload,
} from "@/lib/genrank/service";
import { DEFAULT_INDUSTRY_KEY } from "@/lib/geo/korea-regions";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const [meta, initialOverview] = await Promise.all([
      getRegionalMetaPayload(),
      getOverviewPayload({ industry: DEFAULT_INDUSTRY_KEY }),
    ]);

    return <OverviewHubClient meta={meta} initialOverview={initialOverview} />;
  } catch (error) {
    const message =
      error instanceof GenRankApiError
        ? error.message
        : "GenRank API v2 데이터를 불러오는 중 일시적인 오류가 발생했습니다.";

    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <SiteHeader activePath="/" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              일시적 데이터 로드 제한
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              상권 지도를 불러오지 못했습니다
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">{message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                다시 시도
              </Link>
              <Link
                href="/methodology"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                지표 산출 근거 보기
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
}
