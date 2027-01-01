import Link from "next/link";
import type { Metadata } from "next";
import { RegionIndustrySearch } from "@/components/RegionIndustrySearch";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getRegionalMetaPayload } from "@/lib/genrank/service";
import type { MetaApiResponse } from "@/lib/genrank/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "점수 계산 방법과 데이터 투명성 안내 | AI상권레이더",
  description:
    "AI 추천 차이(맹점 지수), 공략 기회 점수, 맞춤 실행 전략이 어떻게 계산되는지 쉽게 설명하고 정확한 공식과 데이터 운용 기준을 공개합니다.",
};

const SECTION_NAV = [
  { id: "quick-guide", label: "30초 만에 이해하기" },
  { id: "scope", label: "데이터 출처와 AI 6곳" },
  { id: "divergence", label: "AI 추천 차이 공식" },
  { id: "opportunity", label: "공략 기회 점수 공식" },
  { id: "action-rules", label: "참고 채널과 실행 규칙" },
  { id: "operations", label: "표본·캐시·호출 한도 안내" },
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
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-9 sm:px-6">
        {/* Clean Modern Docs Header */}
        <header className="border-b border-[#EAEDF1] pb-6">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#191F28] sm:text-3xl">
            점수 계산 방법과 데이터 투명성 안내
          </h1>
          <p className="mt-2.5 max-w-[68ch] text-[15px] leading-[1.7] text-[#4E5968]">
            AI상권레이더(Local AI Radar)의 모든 점수와 실행 전략은{" "}
            <strong className="font-semibold text-[#191F28]">
              GenRank.com API v2
            </strong>{" "}
            실제 조사 데이터를 바탕으로 정해진 공식에 따라 계산합니다. 외부 AI가
            임의로 문장을 지어내지 않기 때문에 같은 데이터에서는 언제나 같은
            점수와 실행 가이드가 나옵니다.
          </p>
        </header>

        {/* 2-Column Read Layout: Sticky Section Index + Optimal Measure Docs Column */}
        <div className="mt-8 grid gap-10 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <nav
              aria-label="문서 목차"
              className="sticky top-24 space-y-1 border-l-2 border-[#EAEDF1] pl-4 text-xs"
            >
              <p className="mb-2.5 text-[11px] font-bold text-[#8B95A1]">
                목차
              </p>
              {SECTION_NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block py-1.5 font-medium text-[#4E5968] transition-colors hover:text-[#2563EB]"
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-4">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                >
                  ← 지도로 돌아가기
                </Link>
              </div>
            </nav>
          </aside>

          <div className="min-w-0 max-w-[72ch] space-y-12">
            {/* Part 1: 30-Second Plain Korean Guide (2x2 Clean White Cards) */}
            <section id="quick-guide" className="scroll-mt-24 space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                  30초 만에 이해하는 쉬운 설명
                </h2>
                <p className="text-sm text-[#6B7684]">
                  통계나 마케팅 용어 없이 우리 가게 관점에서 핵심만 먼저
                  정리했어요.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E5E8EB] bg-white p-5">
                  <h3 className="text-sm font-bold text-[#191F28]">
                    1. AI 추천 차이(맹점 지수)는 무슨 뜻인가요?
                  </h3>
                  <p className="mt-2 text-sm leading-[1.7] text-[#4E5968]">
                    ChatGPT·Gemini 같은 해외 AI가 추천하는 1~5위와 네이버 AI가
                    추천하는 1~5위가 얼마나 다른지 0~100점으로 보여줍니다.
                    점수가 높을수록 한쪽 AI만 챙기면 다른 AI에서 놓치는 손님이
                    많다는 뜻이에요.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E8EB] bg-white p-5">
                  <h3 className="text-sm font-bold text-[#191F28]">
                    2. 공략 기회 점수와 S·A·B·C 등급은 어떻게 보나요?
                  </h3>
                  <p className="mt-2 text-sm leading-[1.7] text-[#4E5968]">
                    지금 우리 가게가 도전했을 때 AI 추천 순위에 오르기 얼마나
                    쉬운지 나타냅니다. 1위와 2위 차이가 작고, AI 6곳의 1위가
                    엇갈리며, 상위 3곳 쏠림이 적을수록 등급(S·A)이 높습니다.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E8EB] bg-white p-5">
                  <h3 className="text-sm font-bold text-[#191F28]">
                    3. 실행 전략은 어떻게 뽑나요?
                  </h3>
                  <p className="mt-2 text-sm leading-[1.7] text-[#4E5968]">
                    AI 6곳이 실제로 어떤 사이트(네이버 블로그, 플레이스,
                    홈페이지, 유튜브, 전문 플랫폼 등)를 보고 추천했는지 집계한
                    뒤, 정해진 기준에 따라 지금 가장 급한 일부터 3~5가지
                    우선 과제로 정리해 드립니다.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E8EB] bg-white p-5">
                  <h3 className="text-sm font-bold text-[#191F28]">
                    4. 왜 지도에는 15개 상권만 먼저 나오나요?
                  </h3>
                  <p className="mt-2 text-sm leading-[1.7] text-[#4E5968]">
                    전국 {activeRegionCount}개 지역과{" "}
                    {totalRegionalPairs.toLocaleString("ko-KR")}개 상권을 한 번에
                    불러오면 데이터 호출 한도를 금방 쓰게 됩니다. 첫 화면
                    지도에는 권역별 주요 15개 상권을 먼저 보여드리고, 나머지
                    지역은 상단 진단 바에서 바로 조회할 수 있어요.
                  </p>
                </div>
              </div>
            </section>

            {/* Part 2 Divider Heading */}
            <div className="border-t border-[#CBD5E1] pt-8">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#191F28]">
                정확한 계산 공식과 운용 기준 (전문가·심사위원용)
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#6B7684]">
                아래부터는 각 점수의 정확한 수식, 가중치, 데이터 부재 시 대체
                계산(폴백) 기준과 API 캐시 운용 원칙을 그대로 공개합니다.
              </p>
            </div>

            {/* Section 1: Data Scope & Model Panel */}
            <section id="scope" className="scroll-mt-24 space-y-5">
              <h3 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                데이터 출처와 한국 로컬 AI 6곳 패널
              </h3>

              {/* Clean 3-Stat Ledger */}
              <div className="grid grid-cols-1 divide-y divide-[#EAEDF1] rounded-2xl border border-[#E5E8EB] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="flex items-baseline justify-between px-5 py-4 sm:block">
                  <p className="text-xs text-[#6B7684]">측정 지역 수</p>
                  <p className="whitespace-nowrap font-data text-xl font-bold text-[#191F28] sm:mt-1 sm:text-2xl">
                    {activeRegionCount}개
                  </p>
                </div>
                <div className="flex items-baseline justify-between px-5 py-4 sm:block">
                  <p className="text-xs text-[#6B7684]">공개 측정 상권</p>
                  <p className="whitespace-nowrap font-data text-xl font-bold text-[#191F28] sm:mt-1 sm:text-2xl">
                    {totalRegionalPairs.toLocaleString("ko-KR")}개
                  </p>
                </div>
                <div className="flex items-baseline justify-between px-5 py-4 sm:block">
                  <p className="text-xs text-[#6B7684]">최신 기준일</p>
                  <p className="whitespace-nowrap font-data text-xl font-bold text-[#191F28] sm:mt-1 sm:text-2xl">
                    {weekStart ?? "실시간"}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-[1.7] text-[#4E5968]">
                원본 순위, AI 답변, 참고 출처 데이터는{" "}
                <strong className="font-semibold text-[#191F28]">
                  GenRank.com (Source: GenRank.com)
                </strong>
                에서 실시간으로 불러옵니다. AI 추천 차이(맹점 지수), 공략 기회
                점수, 맞춤 실행 전략은 이 데이터를 바탕으로 AI상권레이더(DevLuce)가
                자체 계산한 지표입니다.
              </p>

              {/* Visual Model Panel Split Bar */}
              <div className="space-y-3 rounded-2xl border border-[#E5E8EB] bg-white p-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#1D4ED8]">해외 AI · 4곳 (56%)</span>
                  <span className="text-[#047857]">네이버 AI · 2곳 (44%)</span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                  <div className="h-full bg-[#2563EB]" style={{ width: "56%" }} />
                  <div
                    className="h-full border-l-2 border-white bg-[#059669]"
                    style={{ width: "44%" }}
                  />
                </div>
                <div className="grid gap-2.5 pt-1 text-xs leading-relaxed text-[#4E5968] sm:grid-cols-2">
                  <p>
                    <strong className="text-[#1D4ED8]">해외 AI:</strong> GPT-6
                    Luna(18%), Claude Haiku 5.5(13%), Google AI Overviews(13%),
                    Gemini 3.5 Flash-Lite(12%)
                  </p>
                  <p>
                    <strong className="text-[#047857]">네이버 AI:</strong> 네이버
                    AI 브리핑(33%), 네이버 AI탭(11%)
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: AI Divergence Score */}
            <section
              id="divergence"
              className="scroll-mt-24 space-y-4 border-t border-[#EAEDF1] pt-8"
            >
              <h3 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                AI 추천 차이 · 맹점 지수 (0 ~ 100)
              </h3>
              <p className="text-sm leading-[1.7] text-[#4E5968]">
                해외 AI 그룹의 상위 5곳과 네이버 AI 그룹의 상위 5곳에 순위별
                가중치(1위 5점 ~ 5위 1점)를 부여해 가중 Jaccard 비유사도를
                계산합니다.
              </p>

              <div className="rounded-2xl border border-[#E5E8EB] bg-white p-5 font-code text-xs leading-relaxed text-[#191F28]">
                <p className="text-[#6B7684]">
                  {"// 상위 5개 업체 순위 역가중치 w_r = 6 - r (1위=5점 ~ 5위=1점)"}
                </p>
                <p className="mt-1.5">
                  Similarity = sum(min(w_global(b), w_domestic(b))) /
                  sum(max(w_global(b), w_domestic(b)))
                </p>
                <p className="mt-1.5 font-bold text-[#E11D48]">
                  divergenceScore = round((1 - Similarity) * 100)
                </p>
              </div>

              <ul className="space-y-2 text-xs leading-relaxed text-[#4E5968]">
                <li>
                  <strong className="text-[#191F28]">해석 구간:</strong> 70~100
                  차이가 아주 큼 · 40~69 차이가 있음 · 0~39 추천이 비슷함
                </li>
                <li>
                  <strong className="text-[#191F28]">대체 계산(폴백):</strong>{" "}
                  네이버 AI 그룹 데이터가 없는 경우 전체 개별 모델 쌍(Pairwise)
                  간 가중 Jaccard 비유사도 평균으로 계산하고 &ldquo;전체 AI 모델
                  간 비교 기준&rdquo; 안내를 함께 표시합니다.
                </li>
              </ul>
            </section>

            {/* Section 3: Opportunity Score */}
            <section
              id="opportunity"
              className="scroll-mt-24 space-y-5 border-t border-[#EAEDF1] pt-8"
            >
              <h3 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                공략 기회 점수 (0 ~ 100 · S/A/B/C)
              </h3>
              <p className="text-sm leading-[1.7] text-[#4E5968]">
                한 업체가 독점한 상권보다 1~2위 격차가 좁고, AI마다 1위가
                엇갈리며, 상위 3곳 쏠림이 적은 상권을 진입 여지가 큰 상권으로
                평가합니다.
              </p>

              {/* Visual Weight Bar */}
              <div className="space-y-2">
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                  <div className="bg-[#191F28]" style={{ width: "40%" }} />
                  <div
                    className="border-l-2 border-white bg-[#2563EB]"
                    style={{ width: "35%" }}
                  />
                  <div
                    className="border-l-2 border-white bg-[#059669]"
                    style={{ width: "25%" }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[11px] font-medium text-[#4E5968]">
                  <span>1~2위 격차(역전 여지) 40%</span>
                  <span>AI별 1위 엇갈림 35%</span>
                  <span>상위 쏠림이 적은 정도 25%</span>
                </div>
              </div>

              <div className="divide-y divide-[#EAEDF1] rounded-2xl border border-[#E5E8EB] bg-white text-xs leading-relaxed text-[#4E5968]">
                <div className="p-5">
                  <p className="font-bold text-[#191F28]">
                    1~2위 격차 · 선두 경합도 (가중치 40%)
                  </p>
                  <p className="mt-1.5">
                    95% 신뢰구간이 제공되면 1위 하한과 2~3위 상한의 겹침 비율을
                    사용합니다. 현재 로컬 단일 호출 응답에는 95% 신뢰구간 필드가
                    포함되지 않으므로 1위와 2위의 추천 비율 차이를 사용한 대체
                    수식을 적용합니다.
                  </p>
                  <p className="mt-2 font-code text-[11px] text-[#2563EB]">
                    fallback = clamp(100 - (rate1 - rate2) * 3, 0, 100)
                  </p>
                </div>

                <div className="p-5">
                  <p className="font-bold text-[#191F28]">
                    AI별 1위 엇갈림 · 변동·분산도 (가중치 35%)
                  </p>
                  <p className="mt-1.5">
                    전주 대비 순위 변동이 응답에 있으면 순위 변동 폭과 AI별 1위
                    분산도를 함께 반영합니다. 로컬 단일 호출 응답에는 전주 순위
                    변동이 없어, 불필요한 추가 API 호출을 막기 위해 AI별 1위
                    엇갈림(분산도)만 단독으로 반영합니다.
                  </p>
                  <p className="mt-2 font-code text-[11px] text-[#2563EB]">
                    dispersion = ((M - maxFreq) / (M - 1)) * 100
                  </p>
                </div>

                <div className="p-5">
                  <p className="font-bold text-[#191F28]">
                    상위 쏠림이 적은 정도 · 비독점도 (가중치 25%)
                  </p>
                  <p className="mt-1.5">
                    상위 3개 업체의 합산 추천 점유율(top3Share)이 낮을수록 신규
                    매장이 상위권에 들어갈 여지가 크다고 평가합니다.
                  </p>
                  <p className="mt-2 font-code text-[11px] text-[#2563EB]">
                    fragmentation = clamp((1 - top3Share) * 120, 0, 100)
                  </p>
                </div>
              </div>

              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-data text-xs text-[#4E5968]">
                <span>등급 기준:</span>
                <span className="whitespace-nowrap font-semibold text-[#047857]">
                  S (80+)
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap font-semibold text-[#1D4ED8]">
                  A (60~79)
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap font-semibold text-[#B45309]">
                  B (40~59)
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap font-semibold text-[#6B7684]">
                  C (&lt;40)
                </span>
              </p>
            </section>

            {/* Section 4: Citation Classification & Action Rules */}
            <section
              id="action-rules"
              className="scroll-mt-24 space-y-4 border-t border-[#EAEDF1] pt-8"
            >
              <h3 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                참고 출처 채널 분류와 실행 전략 규칙
              </h3>
              <p className="text-sm leading-[1.7] text-[#4E5968]">
                6개 AI가 실제 답변에 참고한 사이트를 8개 채널(네이버 블로그,
                네이버 플레이스·지도, 네이버 카페, 당근, 유튜브, 티스토리·브런치,
                언론·전문 플랫폼, 공식 홈페이지·기타)로 분류한 뒤 아래 규칙을
                우선순위 순으로 적용합니다. 해당하는 규칙이 3개 미만이면 가장 많이
                참고된 상위 2개 채널과 대표 질문 기반 제안을 더해 항상 3~5개
                실행 가이드를 제공합니다.
              </p>

              <div className="scroll-x-clean overflow-x-auto rounded-2xl border border-[#E5E8EB] bg-white">
                <table className="min-w-[540px] w-full divide-y divide-[#EAEDF1] text-xs">
                  <thead className="bg-[#F8FAFC] text-left font-bold text-[#191F28]">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3">코드</th>
                      <th className="whitespace-nowrap px-4 py-3">발동 조건</th>
                      <th className="whitespace-nowrap px-4 py-3">우선순위</th>
                      <th className="whitespace-nowrap px-4 py-3">실행 방향</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F4F7] text-[#4E5968]">
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R1
                      </td>
                      <td className="px-4 py-3">네이버 블로그 참고 ≥ 35%</td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#BE123C]">
                        가장 급함
                      </td>
                      <td className="px-4 py-3">
                        네이버 블로그에 정보성 글 늘리기
                      </td>
                    </tr>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R2
                      </td>
                      <td className="px-4 py-3">
                        네이버 플레이스·지도 ≥ 15% (로컬)
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#BE123C]">
                        가장 급함
                      </td>
                      <td className="px-4 py-3">
                        플레이스 기본정보와 방문자 리뷰 최신화
                      </td>
                    </tr>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R3
                      </td>
                      <td className="px-4 py-3">AI 추천 차이 ≥ 50</td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#1D4ED8]">
                        지금 기회
                      </td>
                      <td className="px-4 py-3">
                        홈페이지 자주 묻는 질문(FAQ)·가격표 정리
                      </td>
                    </tr>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R4
                      </td>
                      <td className="px-4 py-3">공략 기회 점수 ≥ 60</td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#1D4ED8]">
                        지금 기회
                      </td>
                      <td className="px-4 py-3">
                        빈틈 상권 4~8주 집중 콘텐츠 발행
                      </td>
                    </tr>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R5
                      </td>
                      <td className="px-4 py-3">
                        유튜브 또는 당근 ≥ 10% (로컬)
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#047857]">
                        함께 추천
                      </td>
                      <td className="px-4 py-3">
                        유튜브 영상과 당근 소식으로 신뢰도 보강
                      </td>
                    </tr>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-code font-bold text-[#191F28]">
                        R6
                      </td>
                      <td className="px-4 py-3">
                        공식 홈페이지 + 언론·전문 플랫폼 ≥ 20%
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-[#4E5968]">
                        기본 점검
                      </td>
                      <td className="px-4 py-3">
                        홈페이지와 전문 플랫폼 매장 정보 통일
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Section 5: Technical Operations Colophon */}
            <section
              id="operations"
              className="scroll-mt-24 space-y-3 rounded-2xl border border-[#E5E8EB] bg-[#F2F4F7] p-6"
            >
              <h3 className="text-sm font-bold text-[#191F28]">
                표본 범위·캐시·호출 한도 운용 안내
              </h3>
              <ul className="space-y-2.5 text-xs leading-relaxed text-[#4E5968]">
                <li>
                  <strong className="text-[#191F28]">표본 범위 정직 표기:</strong>{" "}
                  메인 지도와 TOP 5는 전국 3,590개 상권을 일괄 수집하지 않고
                  선택 업종의 주요 상권 15곳(일 100회 이하 한도가 적용되는
                  일요일 KST에는 자동 8곳 축소)을 한 번의 묶음 요청으로 집계하며,
                  화면에 실제 비교 상권 수와 전체 지역 수를 함께 표시합니다.
                </li>
                <li>
                  <strong className="text-[#191F28]">
                    단일 키 런타임 캐싱:
                  </strong>{" "}
                  외부 DB나 Redis 없이 서버 전용 API 키 1개로 동작하며, 상권
                  데이터는 24시간, 지역·업종 목록은 6시간 캐시와 조건부 ETag
                  요청을 사용합니다. API 원본 JSON 파일은 저장소에 넣지
                  않습니다.
                </li>
                <li>
                  <strong className="text-[#191F28]">
                    최선형(Best-Effort) 호출 보호:
                  </strong>{" "}
                  서버리스 인스턴스 메모리에서 잔여 호출량을 추적하는 최선형
                  방어 방식입니다. 남은 호출량이 안전선(일 1,000회 키 기준
                  50회 / 일 100회 키 기준 20회
                  {dailyLimit
                    ? `, 현재 감지 한도 ${dailyLimit.toLocaleString("ko-KR")}회/일`
                    : ""}
                  ) 미만이거나 한도에 도달하면 먼저 저장된 캐시 데이터를 우선
                  보여드리거나 안내 메시지를 표시하며, 임의의 가짜 수치는 절대
                  만들지 않습니다.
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
