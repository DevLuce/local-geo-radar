import Link from "next/link";
import type { Metadata } from "next";
import { DiagnoseClient } from "@/components/DiagnoseClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GenRankApiError } from "@/lib/genrank/client";
import {
  getDiagnosePayload,
  getRegionalMetaPayload,
} from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ categoryKey: string }>;
  searchParams: Promise<{ shop?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { categoryKey } = await params;
  return {
    title: `${decodeURIComponent(categoryKey)} AI 상권 진단 | AI상권레이더`,
    description:
      "해외 AI와 네이버 AI 추천 비교표, 참고 출처 분석, 바로 실행할 AI 노출 전략 안내",
  };
}

export default async function DiagnosePage({ params, searchParams }: PageProps) {
  const [{ categoryKey }, query] = await Promise.all([params, searchParams]);
  const initialShop = typeof query.shop === "string" ? query.shop : "";

  try {
    const [data, meta] = await Promise.all([
      getDiagnosePayload(categoryKey),
      getRegionalMetaPayload().catch(() => null),
    ]);
    return <DiagnoseClient data={data} meta={meta} initialShop={initialShop} />;
  } catch (error) {
    const isNotFound =
      error instanceof GenRankApiError &&
      (error.status === 404 || error.status === 400);
    const message =
      error instanceof GenRankApiError
        ? error.message
        : "상권 진단 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

    return (
      <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
        <SiteHeader activePath="/diagnose" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-[#E5E8EB] bg-white p-7">
            <h1 className="text-xl font-bold text-[#191F28]">
              {isNotFound
                ? "찾으시는 상권 정보가 없어요"
                : "상권 진단을 불러오지 못했어요"}
            </h1>
            <p className="text-sm leading-relaxed text-[#4E5968]">{message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                지도로 돌아가기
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
