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
    title: `${decodeURIComponent(categoryKey)} 1페이지 진단 리포트 | AI상권레이더`,
    description:
      "A4 세로 1장으로 바로 인쇄하거나 PDF로 저장하는 우리 동네 AI 상권 진단 및 30일 실행 체크리스트",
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
        : "리포트 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.";

    return (
      <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
        <SiteHeader activePath="/report" />
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
          <div className="w-full space-y-4 rounded-2xl border border-[#E5E8EB] bg-white p-7">
            <h1 className="text-xl font-bold text-[#191F28]">
              1페이지 리포트를 만들지 못했어요
            </h1>
            <p className="text-sm text-[#4E5968]">{message}</p>
            <Link
              href="/"
              className="inline-block rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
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
