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
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { categoryKey } = await params;
  return {
    title: `${decodeURIComponent(categoryKey)} AI 상권 진단 | 동네AI처방`,
    description:
      "GenRank API v2 기반 해외·네이버 AI 추천 매트릭스 및 결정론적 GEO 실행 처방전",
  };
}

export default async function DiagnosePage({ params }: PageProps) {
  const { categoryKey } = await params;

  try {
    const [data, meta] = await Promise.all([
      getDiagnosePayload(categoryKey),
      getRegionalMetaPayload().catch(() => null),
    ]);
    return <DiagnoseClient data={data} meta={meta} />;
  } catch (error) {
    const isNotFound =
      error instanceof GenRankApiError &&
      (error.status === 404 || error.status === 400);
    const message =
      error instanceof GenRankApiError
        ? error.message
        : "상권 진단 데이터를 불러오지 못했습니다.";

    return (
      <div className="flex min-h-screen flex-col bg-[#F7F5F0]">
        <SiteHeader activePath="/diagnose" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-xl border border-[#D8D3C8] bg-white p-6">
            <h1 className="text-xl font-bold text-[#14161A]">
              {isNotFound
                ? "요청하신 상권을 찾을 수 없습니다"
                : "상권 진단을 표시할 수 없습니다"}
            </h1>
            <p className="text-sm leading-relaxed text-[#4A505A]">{message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="rounded-lg bg-[#14161A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2B3038]"
              >
                지도로 돌아가기
              </Link>
              <Link
                href="/methodology"
                className="rounded-lg border border-[#D8D3C8] bg-white px-4 py-2 text-sm font-semibold text-[#14161A] hover:bg-[#F7F5F0]"
              >
                산출 근거 보기
              </Link>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
}
