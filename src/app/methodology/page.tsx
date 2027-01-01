import Link from "next/link";
import type { Metadata } from "next";
import { RegionIndustrySearch } from "@/components/RegionIndustrySearch";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getRegionalMetaPayload } from "@/lib/genrank/service";
import type { MetaApiResponse } from "@/lib/genrank/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "지표 산출 근거 & 데이터 투명성 안내 | 동네AI처방",
  description:
    "AI 맹점 지수, 공략 기회 지수, 인용 출처 채널 분류 및 결정론적 GEO 처방 규칙과 데이터 캐시·한계 안내",
};

const SECTION_NAV = [
  { id: "scope", label: "데이터 출처와 모델 패널" },
  { id: "divergence", label: "AI 맹점 지수" },
  { id: "opportunity", label: "공략 기회 지수" },
  { id: "prescriptions", label: "인용 분류와 GEO 처방 규칙" },
  { id: "operations", label: "표본·캐시·쿼터 운용 고지" },
] as const;

export default async function MethodologyPage() {
  let meta: MetaApiResponse | null = null;
  try {
    meta = await getRegionalMetaPayload();
  } catch {
    meta = null;
  }

  const weekStart = meta?.weekStart ?? null;
  const activeRegionCount = meta?.activeRegionCount ?? 75;
  const totalRegionalPairs = meta?.totalRegionalPairs ?? 3590;
  const dailyLimit = meta?.quota.dailyLimit ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0]">
      <SiteHeader
        weekStart={weekStart}
        activePath="/methodology"
        searchSlot={
          meta ? (
            <RegionIndustrySearch
              regions={meta.regions}
              availableIndustries={meta.availableIndustries}
              featuredIndustryKeys={meta.featuredIndustries.map((f) => f.key)}
            />
          ) : undefined
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {/* Editorial Monograph Header */}
        <header className="border-b-2 border-[#14161A] pb-5">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#14161A] sm:text-3xl">
            지표 산출 근거 및 데이터 투명성 안내
          </h1>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[#4A505A]">
            동네AI처방(Local GEO Radar)의 모든 점수와 실행 처방은{" "}
            <strong className="font-semibold text-[#14161A]">
              GenRank.com API v2
            </strong>{" "}
            실측 데이터를 바탕으로 순수 결정론적 수식으로 계산됩니다. 외부 생성형
            AI에 문장 생성을 맡기지 않으므로 동일한 입력 데이터에서 항상 동일한
            근거와 처방이 재현됩니다.
          </p>
        </header>

        {/* 2-Column Read Layout: Sticky Section Index + Optimal Measure Prose Column */}
        <div className="mt-8 grid gap-10 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <nav
              aria-label="문서 목차"
              className="sticky top-24 space-y-1 border-l border-[#DCD7CD] pl-3.5 text-xs"
            >
              <p className="mb-2 font-data text-[10px] font-bold tracking-wider text-[#6C727E]">
                METHODOLOGY
              </p>
              {SECTION_NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block py-1 font-medium text-[#4A505A] transition-colors hover:text-[#14161A]"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-4">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 font-semibold text-[#14161A] underline"
                >
                  ← 지도로 돌아가기
                </Link>
              </div>
            </nav>
          </aside>

          <div className="max-w-[70ch] space-y-10">
            {/* Section 1: Data Scope & Model Panel */}
            <section id="scope" className="scroll-mt-24 space-y-4">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#14161A]">
                데이터 출처와 한국 로컬 AI 모델 패널
              </h2>

              {/* Unboxed Ruled 3-Stat Ledger */}
              <div className="grid grid-cols-3 divide-x divide-[#DCD7CD] border-y border-[#DCD7CD] py-3.5">
                <div className="pr-4">
                  <p className="text-xs text-[#6C727E]">활성 측정 지역</p>
                  <p className="mt-1 font-data text-2xl font-bold text-[#14161A]">
                    {activeRegionCount}개
                  </p>
                </div>
                <div className="px-4">
                  <p className="text-xs text-[#6C727E]">공개 측정 상권</p>
                  <p className="mt-1 font-data text-2xl font-bold text-[#14161A]">
                    {totalRegionalPairs.toLocaleString("ko-KR")}개
                  </p>
                </div>
                <div className="pl-4">
                  <p className="text-xs text-[#6C727E]">최신 완료 회차</p>
                  <p className="mt-1 font-data text-xl font-bold text-[#14161A] sm:text-2xl">
                    {weekStart ?? "실시간"}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#343A44]">
                원본 순위·응답·인용 출처 데이터는{" "}
                <strong className="font-semibold text-[#14161A]">
                  Source: GenRank.com
                </strong>
                에서 실시간 조회합니다. 아래에 정의된 AI 맹점 지수, 공략 기회 지수,
                GEO 처방전은 해당 실측 데이터를 기반으로 동네AI처방(DevLuce)이 독자
                산출한 의사결정 지표입니다.
              </p>

              {/* Visual Model Panel Split Bar */}
              <div className="space-y-2.5 rounded-lg border border-[#E4E0D8] bg-white p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#244A70]">해외 AI 그룹 · 4개 (56%)</span>
                  <span className="text-[#0F6E66]">
                    국내 네이버 AI 그룹 · 2개 (44%)
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                  <div className="h-full bg-[#244A70]" style={{ width: "56%" }} />
                  <div
                    className="h-full border-l-2 border-white bg-[#0F6E66]"
                    style={{ width: "44%" }}
                  />
                </div>
                <div className="grid gap-2 pt-1 text-xs text-[#4A505A] sm:grid-cols-2">
                  <p>
                    <strong className="text-[#244A70]">해외 AI:</strong> GPT-6
                    Luna(18%), Claude Haiku 5.5(13%), Google AI Overviews(13%),
                    Gemini 3.5 Flash-Lite(12%)
                  </p>
                  <p>
                    <strong className="text-[#0F6E66]">네이버 AI:</strong> 네이버
                    AI 브리핑(33%), 네이버 AI탭(11%)
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: AI Divergence Score */}
            <section
              id="divergence"
              className="scroll-mt-24 space-y-3 border-t border-[#DCD7CD] pt-8"
            >
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#14161A]">
                AI 맹점 지수 (0 ~ 100)
              </h2>
              <p className="text-sm leading-relaxed text-[#343A44]">
                <strong>핵심 해석:</strong> 해외 AI가 추천하는 상위 5곳과 네이버 AI가
                추천하는 상위 5곳이 얼마나 서로 다른지 측정합니다. 100점에 가까울수록
                한쪽 플랫폼에서만 노출되고 다른 쪽에서는 완전히 누락되는 맹점이
                심합니다.
              </p>

              <div className="rounded-lg border border-[#E4E0D8] bg-white p-4 font-data text-xs leading-relaxed text-[#14161A]">
                <p className="text-[#6C727E]">
                  {"// 상위 5개 업체 순위 역가중치 w_r = 6 - r (1위=5점 ~ 5위=1점)"}
                </p>
                <p className="mt-1">
                  Similarity = sum(min(w_global(b), w_domestic(b))) /
                  sum(max(w_global(b), w_domestic(b)))
                </p>
                <p className="mt-1 font-bold text-[#C4342D]">
                  divergenceScore = round((1 - Similarity) * 100)
                </p>
              </div>

              <ul className="space-y-1.5 text-xs leading-relaxed text-[#4A505A]">
                <li>
                  <strong className="text-[#14161A]">해석 구간:</strong> 70~100
                  극심한 맹점 · 40~69 중간 격차 · 0~39 높은 합의
                </li>
                <li>
                  <strong className="text-[#14161A]">폴백 기준:</strong> 국내
                  네이버 그룹 데이터가 없는 경우 전체 개별 모델 쌍(Pairwise) 간
                  가중 Jaccard 비유사도 평균으로 산출하고 &ldquo;전체 AI 모델 간
                  편차 기준&rdquo; 배지를 명시합니다.
                </li>
              </ul>
            </section>

            {/* Section 3: Opportunity Score */}
            <section
              id="opportunity"
              className="scroll-mt-24 space-y-4 border-t border-[#DCD7CD] pt-8"
            >
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#14161A]">
                공략 기회 지수 (0 ~ 100 · S/A/B/C)
              </h2>
              <p className="text-sm leading-relaxed text-[#343A44]">
                <strong>핵심 해석:</strong> 특정 브랜드가 확고하게 독점한 상권보다,
                선두 격차가 좁고 AI 모델마다 1위가 엇갈리며 상위 3곳 집중도가 낮은
                상권일수록 지금 GEO 공략 시 진입 여지가 크다고 평가합니다.
              </p>

              {/* Visual Weight Bar */}
              <div className="space-y-1.5">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                  <div className="bg-[#14161A]" style={{ width: "40%" }} />
                  <div
                    className="border-l-2 border-white bg-[#244A70]"
                    style={{ width: "35%" }}
                  />
                  <div
                    className="border-l-2 border-white bg-[#0F6E66]"
                    style={{ width: "25%" }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 font-data text-[11px] text-[#4A505A]">
                  <span>선두 경합도 40%</span>
                  <span>변동·분산도 35%</span>
                  <span>비독점도 25%</span>
                </div>
              </div>

              <div className="divide-y divide-[#E4E0D8] rounded-lg border border-[#E4E0D8] bg-white text-xs leading-relaxed text-[#343A44]">
                <div className="p-4">
                  <p className="font-bold text-[#14161A]">
                    선두 경합도 (가중치 40%)
                  </p>
                  <p className="mt-1">
                    95% 신뢰구간이 제공되면 1위 하한과 2~3위 상한의 겹침 비율을
                    사용합니다. 현재 로컬 단일 호출 응답에는 95% 신뢰구간 필드가
                    직접 제공되지 않으므로 1·2위 언급률 격차 기반 폴백 수식을
                    투명하게 적용합니다.
                  </p>
                  <p className="mt-1.5 font-data text-[11px] text-[#244A70]">
                    fallback = clamp(100 - (rate1 - rate2) * 3, 0, 100)
                  </p>
                </div>

                <div className="p-4">
                  <p className="font-bold text-[#14161A]">
                    변동·분산도 (가중치 35%)
                  </p>
                  <p className="mt-1">
                    전주 대비 순위 델타가 응답에 포함된 경우 순위 변동 절대값과
                    모델별 1위 분산도를 결합합니다. 로컬 단일 호출 응답에는 전주
                    순위 델타가 포함되지 않으므로 쿼터 절약을 위해 AI 모델별 1위
                    분산도 단독 기준을 적용합니다.
                  </p>
                  <p className="mt-1.5 font-data text-[11px] text-[#244A70]">
                    dispersion = ((M - maxFreq) / (M - 1)) * 100
                  </p>
                </div>

                <div className="p-4">
                  <p className="font-bold text-[#14161A]">
                    비독점도 (가중치 25%)
                  </p>
                  <p className="mt-1">
                    상위 3개 업체 합산 점유율(top3Share)이 낮을수록 롱테일 신규
                    진입 여지가 높게 평가됩니다.
                  </p>
                  <p className="mt-1.5 font-data text-[11px] text-[#244A70]">
                    fragmentation = clamp((1 - top3Share) * 120, 0, 100)
                  </p>
                </div>
              </div>

              <p className="font-data text-xs text-[#4A505A]">
                등급 기준: S (80+) · A (60~79) · B (40~59) · C (&lt;40)
              </p>
            </section>

            {/* Section 4: Citation Classification & GEO Rules */}
            <section
              id="prescriptions"
              className="scroll-mt-24 space-y-3 border-t border-[#DCD7CD] pt-8"
            >
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#14161A]">
                인용 출처 채널 분류와 GEO 처방 규칙
              </h2>
              <p className="text-sm leading-relaxed text-[#343A44]">
                6개 AI 모델이 실제 답변에 인용한 도메인을 8개 채널(네이버 블로그,
                네이버 플레이스/지도, 네이버 카페, 당근, 유튜브, 외부 블로그,
                언론·버티컬 플랫폼, 공식 홈페이지/기타)로 분류한 뒤 아래 규칙을
                우선순위 순으로 평가합니다. 매칭 규칙이 3개 미만이면 최다 인용 상위
                2개 채널과 실측 대표 질문 기반 보충안을 더해 항상 3~5개 처방을
                제공합니다.
              </p>

              <div className="overflow-x-auto rounded-lg border border-[#E4E0D8] bg-white">
                <table className="min-w-full divide-y divide-[#E4E0D8] text-xs">
                  <thead className="bg-[#F7F5F0] text-left font-bold text-[#14161A]">
                    <tr>
                      <th className="px-3.5 py-2.5">코드</th>
                      <th className="px-3.5 py-2.5">발동 조건</th>
                      <th className="px-3.5 py-2.5">우선순위</th>
                      <th className="px-3.5 py-2.5">처방 방향</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-[#343A44]">
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R1</td>
                      <td className="px-3.5 py-2.5">네이버 블로그 인용 ≥ 35%</td>
                      <td className="px-3.5 py-2.5 font-bold text-[#C4342D]">
                        긴급
                      </td>
                      <td className="px-3.5 py-2.5">
                        네이버 블로그 정보형 포스팅 집중 보강
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R2</td>
                      <td className="px-3.5 py-2.5">
                        네이버 플레이스/지도 ≥ 15% (로컬)
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-[#C4342D]">
                        긴급
                      </td>
                      <td className="px-3.5 py-2.5">
                        플레이스 기본정보·대표 키워드·방문자 리뷰 최신화
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R3</td>
                      <td className="px-3.5 py-2.5">AI 맹점 지수 ≥ 50</td>
                      <td className="px-3.5 py-2.5 font-bold text-[#244A70]">
                        기회
                      </td>
                      <td className="px-3.5 py-2.5">
                        해외 AI용 공식 홈페이지 FAQ·가격·서비스 구조화
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R4</td>
                      <td className="px-3.5 py-2.5">공략 기회 지수 ≥ 60</td>
                      <td className="px-3.5 py-2.5 font-bold text-[#244A70]">
                        기회
                      </td>
                      <td className="px-3.5 py-2.5">
                        선두 미고착 상권 4~8주 집중 콘텐츠 발행 권고
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R5</td>
                      <td className="px-3.5 py-2.5">
                        유튜브 또는 당근 ≥ 10% (로컬)
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-[#0F6E66]">
                        확장
                      </td>
                      <td className="px-3.5 py-2.5">
                        영상·로컬 커뮤니티 신뢰 신호 보강
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 font-data font-bold">R6</td>
                      <td className="px-3.5 py-2.5">
                        공식 사이트 + 버티컬/언론 ≥ 20%
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-[#4A505A]">
                        방어
                      </td>
                      <td className="px-3.5 py-2.5">
                        공식 사이트 및 전문 플랫폼 정보 일치성 점검
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Section 5: Technical Operations Colophon (Quiet Muted Surface) */}
            <section
              id="operations"
              className="scroll-mt-24 space-y-3 rounded-xl border border-[#DCD7CD] bg-[#EFECE5]/75 p-5"
            >
              <h2 className="text-sm font-bold text-[#14161A]">
                기술적 투명성 및 API 운용 고지
              </h2>
              <ul className="space-y-2 text-xs leading-relaxed text-[#4A505A]">
                <li>
                  <strong className="text-[#14161A]">표본 범위 정직 표기:</strong>{" "}
                  메인 지도와 TOP 5는 전국 3,590개 상권을 일괄 크롤링하지 않고
                  선택 업종의 대표 분석 상권 15곳(일 100회 이하 한도가 적용되는
                  일요일 KST에는 자동 8곳 축소)을 벌크 1회 요청으로 집계하며,
                  화면에 실제 표본 수와 전체 측정 지역 수를 함께 명시합니다.
                </li>
                <li>
                  <strong className="text-[#14161A]">
                    단일 키 런타임 캐싱:
                  </strong>{" "}
                  외부 DB나 Redis 없이 서버 전용 API 키 1개로 동작하며, 상권
                  데이터 24시간·메타데이터 6시간 런타임 캐시와 조건부 ETag 요청을
                  사용합니다. 원시 API 응답 JSON 덤프를 저장소에 커밋하지 않습니다.
                </li>
                <li>
                  <strong className="text-[#14161A]">
                    최선형(Best-Effort) 쿼터 가드 한계:
                  </strong>{" "}
                  서버리스 인스턴스 메모리의 잔여 쿼터 추적은 분산 원자적 카운터가
                  아닌 최선형 방어입니다. 잔여 호출량이 안전선(일 1,000회 키 기준
                  50회 / 일 100회 키 기준 20회
                  {dailyLimit ? `, 현재 감지 한도 ${dailyLimit}회/일` : ""})
                  미만이거나 호출 한도 초과 시 최근 캐시 데이터를 우선 표시하거나
                  안내 메시지를 반환하며 가짜 수치를 생성하지 않습니다.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
