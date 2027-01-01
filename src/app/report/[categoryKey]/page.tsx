import Link from "next/link";
import type { Metadata } from "next";
import { ReportClient } from "@/components/ReportClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GenRankApiError } from "@/lib/genrank/client";
import { getDiagnosePayload } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

interface ReportPageProps {
  params: Promise<{ categoryKey: string }>;
  searchParams: Promise<{ agency?: string; target?: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { categoryKey } = await params;
  return {
    title: `${decodeURIComponent(categoryKey)} 1페이지 진단 리포트 | 동네AI처방`,
    description:
      "A4 세로 1장 인쇄/PDF 저장용 로컬 AI 상권 진단 및 30일 GEO 실행 리포트",
  };
}

export default async function ReportPage({
  params,
  searchParams,
}: ReportPageProps) {
  const [{ categoryKey }, query] = await Promise.all([params, searchParams]);

  try {
    const data = await getDiagnosePayload(categoryKey);
    return (
      <ReportClient
        data={data}
        initialAgency={typeof query.agency === "string" ? query.agency : ""}
        initialTarget={typeof query.target === "string" ? query.target : ""}
      />
    );
  } catch (error) {
    const message =
      error instanceof GenRankApiError
        ? error.message
        : "리포트 데이터를 불러오지 못했습니다.";

    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <SiteHeader activePath="/report" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h1 className="text-xl font-bold text-slate-900">
              1페이지 리포트를 생성할 수 없습니다
            </h1>
            <p className="text-sm text-slate-600">{message}</p>
            <Link
              href="/"
              className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              지도로 돌아가기
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }
}
