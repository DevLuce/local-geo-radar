import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-slate-700">
            Source: GenRank.com (API v2 실시간 연동)
          </p>
          <p>
            AI 맹점 지수, 공략 기회 지수, 결정론적 GEO 처방전은 GenRank API v2 실측
            데이터를 바탕으로 동네AI처방(DevLuce)이 독자 산출한 의사결정 지표이며,
            GenRank.com의 공식 순위 해석이나 보증을 의미하지 않습니다.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <Link
            href="/methodology"
            className="font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
          >
            지표 산출 근거 &amp; 투명성 안내
          </Link>
          <span className="text-slate-400">Maintained by DevLuce</span>
        </div>
      </div>
    </footer>
  );
}
