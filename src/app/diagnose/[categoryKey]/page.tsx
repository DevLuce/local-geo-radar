import Link from "next/link";
import type { Metadata } from "next";
import { DiagnoseClient } from "@/components/DiagnoseClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GenRankApiError } from "@/lib/genrank/client";
import { getDiagnosePayload } from "@/lib/genrank/service";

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
    const data = await getDiagnosePayload(categoryKey);
    return <DiagnoseClient data={data} />;
  } catch (error) {
    const isNotFound =
      error instanceof GenRankApiError &&
      (error.status === 404 || error.status === 400);
    const message =
      error instanceof GenRankApiError
        ? error.message
        : "상권 진단 데이터를 불러오지 못했습니다.";

    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <SiteHeader activePath="/diagnose" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              {isNotFound ? "상권 확인 불가" : "일시적 조회 제한"}
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              상권 진단을 표시할 수 없습니다
            </h1>
            <p className="text-sm text-slate-600">{message}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                지도로 돌아가기
              </Link>
              <Link
                href="/methodology"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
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
