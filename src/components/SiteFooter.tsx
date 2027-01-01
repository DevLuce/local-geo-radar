import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-[#E4E0D8] bg-[#FFFFFF] print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-[#6C727E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-[#14161A]">
            Source: GenRank.com{" "}
            <span className="font-normal text-[#6C727E]">
              · AI 추천 데이터 실시간 연동
            </span>
          </p>
          <p className="max-w-3xl leading-relaxed">
            AI 추천 차이(맹점 지수), 공략 기회 점수, 맞춤 실행 전략은 GenRank
            API v2 데이터를 바탕으로 AI상권레이더(DevLuce)가 자체 계산한 지표이며,
            GenRank.com의 공식 해석이나 보증을 의미하지 않습니다.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <Link
            href="/methodology"
            className="font-semibold text-[#14161A] underline decoration-[#C8C3B8] hover:decoration-[#14161A]"
          >
            계산 방법 보기
          </Link>
          <span className="font-data text-[11px] text-[#6C727E]">DevLuce</span>
        </div>
      </div>
    </footer>
  );
}
