import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getRegionalMetaPayload } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "지표 산출 근거 & 데이터 투명성 안내 | 동네AI처방",
  description:
    "AI 맹점 지수, 공략 기회 지수, 인용 출처 채널 분류 및 결정론적 GEO 처방 규칙과 데이터 캐시·한계 안내",
};

export default async function MethodologyPage() {
  let weekStart: string | null = null;
  let activeRegionCount = 75;
  let totalRegionalPairs = 3590;
  let dailyLimit: number | null = null;

  try {
    const meta = await getRegionalMetaPayload();
    weekStart = meta.weekStart;
    activeRegionCount = meta.activeRegionCount;
    totalRegionalPairs = meta.totalRegionalPairs;
    dailyLimit = meta.quota.dailyLimit;
  } catch {
    // Methodology page stays readable even if upstream API is temporarily unavailable.
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader weekStart={weekStart} activePath="/methodology" />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            ← 우리 동네 AI 맹점 지도로 돌아가기
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            지표 산출 근거 &amp; 데이터 투명성 안내
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            동네AI처방(Local GEO Radar)의 모든 점수와 GEO 처방전은{" "}
            <strong className="text-slate-900">GenRank.com API v2</strong> 실측
            데이터를 바탕으로 순수 결정론적 수식(`src/lib/analytics/*`)에 의해
            산출됩니다. 외부 유료 LLM으로 처방 문장을 생성하지 않습니다.
          </p>
        </div>

        {/* 1. Data Scope & Attribution */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            1. 데이터 출처, 측정 범위 및 모델 패널
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">활성 로컬 측정 지역</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {activeRegionCount}개
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">공개 측정 상권(업종×지역)</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {totalRegionalPairs.toLocaleString("ko-KR")}개
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs text-slate-500">최근 완료 주간 회차</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {weekStart ?? "실시간 조회"}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-slate-700">
            <p>
              <strong className="text-slate-900">출처 표기:</strong>{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold">
                Source: GenRank.com
              </code>
              . 단, 아래의 <strong>AI 맹점 지수</strong>,{" "}
              <strong>공략 기회 지수</strong>,{" "}
              <strong>GEO 실행 처방전</strong>은 GenRank.com 원본 순위·인용 데이터를
              기반으로 동네AI처방(DevLuce)이 독자 산출한 파생 지표입니다.
            </p>
            <p>
              <strong className="text-slate-900">
                한국 로컬 AI 모델 패널 (총 6개):
              </strong>
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600">
              <li>
                <strong>해외 AI 그룹 (4개, 패널 가중치 합 56%):</strong> GPT-6
                Luna(18%), Claude Haiku 5.5(13%), Google AI Overviews(13%),
                Gemini 3.5 Flash-Lite(12%)
              </li>
              <li>
                <strong>국내 네이버 AI 그룹 (2개, 패널 가중치 합 44%):</strong>{" "}
                네이버 AI 브리핑(33%), 네이버 AI탭(11%)
              </li>
            </ul>
          </div>
        </section>

        {/* 2. AI Divergence Score */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            2. AI 맹점 지수 (Divergence Score · 0 ~ 100)
          </h2>
          <p className="text-sm text-slate-700">
            해외 AI 그룹과 국내 네이버 AI 그룹의 상위 5개 추천 업체 집합에 순위
            역가중치(
            <code className="rounded bg-slate-100 px-1 text-xs">
              w_r = 6 - r
            </code>
            , 1위=5점 ~ 5위=1점)를 부여한 뒤 <strong>가중 Jaccard 비유사도</strong>
            를 계산합니다.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800">
            <p>
              Similarity = sum(min(w_global(b), w_domestic(b))) /
              sum(max(w_global(b), w_domestic(b)))
            </p>
            <p className="mt-1">
              divergenceScore = round((1 - Similarity) * 100)
            </p>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-slate-600">
            <li>
              <strong>등급 구간:</strong> 70~100 극심한 맹점 · 40~69 중간 격차 ·
              0~39 높은 합의
            </li>
            <li>
              <strong>폴백 규칙:</strong> 국내(네이버) 그룹 데이터가 없는 상권은
              전체 개별 모델 쌍(Pairwise) 가중 Jaccard 비유사도 평균으로 계산하고{" "}
              <code className="rounded bg-slate-100 px-1">
                &quot;전체 AI 모델 간 편차 기준&quot;
              </code>{" "}
              배지를 표시합니다.
            </li>
          </ul>
        </section>

        {/* 3. Opportunity Score */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            3. 공략 기회 지수 (Opportunity Score · 0 ~ 100, S/A/B/C)
          </h2>
          <p className="text-sm text-slate-700">
            상권 내 선두 고착도가 낮고 AI 모델 간 1위가 분산되어 있을수록 신규 진입
            여지가 크다고 평가합니다. 3개 하위 지표(각 0~100 정규화)를 40% / 35% /
            25% 가중 합산합니다.
          </p>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-bold text-slate-900">
                ① 선두 경합도 (가중치 40%)
              </p>
              <p className="mt-1">
                95% 신뢰구간(CI)이 제공되면 1위 하한과 2~3위 상한의 겹침 비율을
                사용합니다. 현재 GenRank API v2 로컬 단일 호출 응답에는 95% CI 필드가
                직접 제공되지 않으므로, 정의된 폴백 수식{" "}
                <code className="rounded bg-white px-1">
                  clamp(100 - (rate1 - rate2) * 3, 0, 100)
                </code>
                을 투명하게 적용합니다.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-bold text-slate-900">
                ② 변동·분산도 (가중치 35%)
              </p>
              <p className="mt-1">
                단일 응답에 전주 대비 델타가 있으면 순위 변동 절대값과 모델별 1위
                분산도를 결합합니다. 로컬 단일 호출 응답은 전주 순위 델타를 포함하지
                않으므로 쿼터 절약을 위해{" "}
                <strong>AI 모델별 1위 분산도 단독 기준</strong>(
                <code className="rounded bg-white px-1">
                  ((M - maxFreq) / (M - 1)) * 100
                </code>
                )으로 계산합니다.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-bold text-slate-900">
                ③ 비독점도 (가중치 25%)
              </p>
              <p className="mt-1">
                상위 3개 업체 합산 점유율(top3Share)이 낮을수록 롱테일 진입 여지가
                큽니다:{" "}
                <code className="rounded bg-white px-1">
                  clamp((1 - top3Share) * 120, 0, 100)
                </code>
                .
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-600">
            <strong>등급 기준:</strong> S (80+) · A (60~79) · B (40~59) · C (&lt;40)
          </p>
        </section>

        {/* 4. Citations & Deterministic Prescription Rules */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            4. 인용 출처 채널 분류 &amp; 결정론적 GEO 처방 규칙 (R1~R6)
          </h2>
          <p className="text-sm text-slate-700">
            AI 응답에 포함된 인용 URL/도메인을 8개 채널(네이버 블로그, 네이버
            플레이스/지도, 네이버 카페, 당근, 유튜브, 외부 블로그, 언론·버티컬
            플랫폼, 공식 홈페이지/기타)로 분류한 뒤 아래 규칙을 우선순위 순으로
            적용합니다.
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-left font-bold text-slate-700">
                <tr>
                  <th className="px-3 py-2">규칙</th>
                  <th className="px-3 py-2">발동 조건</th>
                  <th className="px-3 py-2">등급</th>
                  <th className="px-3 py-2">권고 실행 처방</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                <tr>
                  <td className="px-3 py-2 font-bold">R1</td>
                  <td className="px-3 py-2">네이버 블로그 인용 ≥ 35%</td>
                  <td className="px-3 py-2 font-bold text-red-700">긴급</td>
                  <td className="px-3 py-2">네이버 블로그 정보형 포스팅 집중 보강</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-bold">R2</td>
                  <td className="px-3 py-2">네이버 플레이스/지도 인용 ≥ 15% (로컬)</td>
                  <td className="px-3 py-2 font-bold text-red-700">긴급</td>
                  <td className="px-3 py-2">
                    플레이스 기본정보·대표 키워드·방문자 리뷰 최신화
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-bold">R3</td>
                  <td className="px-3 py-2">AI 맹점 지수 ≥ 50</td>
                  <td className="px-3 py-2 font-bold text-blue-700">기회</td>
                  <td className="px-3 py-2">
                    해외 AI용 공식 홈페이지 FAQ·가격·서비스 정보 구조화
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-bold">R4</td>
                  <td className="px-3 py-2">공략 기회 지수 ≥ 60</td>
                  <td className="px-3 py-2 font-bold text-blue-700">기회</td>
                  <td className="px-3 py-2">
                    선두 미고착 빈틈 상권 — 4~8주 집중 콘텐츠 발행 권고
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-bold">R5</td>
                  <td className="px-3 py-2">유튜브 또는 당근 인용 ≥ 10% (로컬)</td>
                  <td className="px-3 py-2 font-bold text-emerald-700">확장</td>
                  <td className="px-3 py-2">영상/로컬 커뮤니티 신뢰 신호 보강</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-bold">R6</td>
                  <td className="px-3 py-2">공식 사이트 + 버티컬/언론 ≥ 20%</td>
                  <td className="px-3 py-2 font-bold text-slate-700">방어</td>
                  <td className="px-3 py-2">
                    공식 사이트 및 업종 전문 플랫폼 정보 일치성 점검
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-600">
            매칭 규칙이 3개 미만인 경우 최다 인용 상위 2개 채널과 실측 대표 질문 기반
            보충 처방을 자동 추가해 항상 3~5개의 구체적인 실행안을 제공합니다.
          </p>
        </section>

        {/* 5. Sample Scope, Caching & Quota Guard Transparency */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">
            5. 표본 범위, 캐싱 및 쿼터 가드 한계 안내
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>
              <strong>표본 범위 정직 표기:</strong> 메인 지도(`/`)와 TOP 5는 전국
              3,590개 페어를 동시 크롤링하지 않고, 선택 업종의{" "}
              <strong>대표 분석 상권 15곳</strong>(일 한도 100회 이하인 일요일 KST
              측정일에는 자동 8곳 축소)만 벌크 1회 요청으로 집계합니다. 화면에 항상{" "}
              <code className="rounded bg-slate-100 px-1 text-xs">
                주요 분석 상권 N곳 기준 · 전체 측정 M곳
              </code>
              을 명시합니다.
            </li>
            <li>
              <strong>단일 키 런타임 캐싱:</strong> 외부 DB나 Redis 없이{" "}
              <code className="rounded bg-slate-100 px-1 text-xs">
                GENRANK_API_KEY
              </code>{" "}
              1개만으로 동작하며, Next.js Data Cache(상권 데이터 24시간, 메타데이터
              6시간) 및 <code className="rounded bg-slate-100 px-1 text-xs">ETag</code>{" "}
              조건부 요청을 활용합니다. 원시 API JSON 덤프를 저장소에 커밋하지
              않습니다.
            </li>
            <li>
              <strong>최선형(Best-Effort) 쿼터 가드 한계:</strong> 서버리스
              인스턴스 메모리의{" "}
              <code className="rounded bg-slate-100 px-1 text-xs">
                X-Quota-Remaining
              </code>{" "}
              추적은 분산 원자적 카운터가 아닌 최선형 방어입니다. 잔여 호출이
              안전선(일 1,000회 키 기준 50회 / 일 100회 키 기준 20회
              {dailyLimit ? `, 현재 감지 한도 ${dailyLimit}회/일` : ""}) 미만이거나
              HTTP 429 발생 시 최근 캐시 데이터를 우선 표시하거나 안내 메시지를
              반환하며 가짜 데이터를 노출하지 않습니다.
            </li>
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
