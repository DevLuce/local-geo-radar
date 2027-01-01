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
        : "상권 데이터를 불러오는 중 일시적인 문제가 생겼어요. 잠시 후 다시 시도해 주세요.";

    return (
      <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
        <SiteHeader activePath="/" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-[#E5E8EB] bg-white p-7">
            <h1 className="text-xl font-bold text-[#191F28]">
              지도를 불러오지 못했어요
            </h1>
            <p className="text-sm leading-relaxed text-[#4E5968]">{message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                다시 불러오기
              </Link>
              <Link
                href="/methodology"
                className="rounded-xl border border-[#E5E8EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#4E5968] hover:bg-[#F2F4F7]"
              >
                계산 방법 보기
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
}
