"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  KoreaLocalMap,
  type MapMetricMode,
} from "@/components/KoreaLocalMap";
import { RegionIndustrySearch } from "@/components/RegionIndustrySearch";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  getDivergenceStyle,
  getOpportunityStyle,
} from "@/components/score-styles";
import type {
  MetaApiResponse,
  OverviewApiResponse,
  RegionOverviewItem,
} from "@/lib/genrank/types";

interface OverviewHubClientProps {
  meta: MetaApiResponse;
  initialOverview: OverviewApiResponse;
}

export function OverviewHubClient({
  meta,
  initialOverview,
}: OverviewHubClientProps) {
  const [selectedIndustry, setSelectedIndustry] = useState(
    initialOverview.industry.key,
  );
  const [overview, setOverview] = useState<OverviewApiResponse>(initialOverview);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initialOverview.items[0]?.diagnosisKey ?? null,
  );
  const [metricMode, setMetricMode] = useState<MapMetricMode>("divergence");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [loadingIndustry, setLoadingIndustry] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const clientCacheRef = useRef<Map<string, OverviewApiResponse>>(
    new Map([[initialOverview.industry.key, initialOverview]]),
  );

  const industryNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ind of meta.availableIndustries) {
      map.set(ind.key, ind.nameKo);
    }
    return map;
  }, [meta.availableIndustries]);

  const regionRecordBySlug = useMemo(() => {
    const map = new Map<string, MetaApiResponse["regions"][number]>();
    for (const region of meta.regions) {
      map.set(region.slug, region);
    }
    return map;
  }, [meta.regions]);

  const featuredOrder = useMemo(
    () =>
      new Map<string, number>(
        meta.featuredIndustries.map((ind, idx) => [ind.key, idx]),
      ),
    [meta.featuredIndustries],
  );

  const selectedItem: RegionOverviewItem | null = useMemo(() => {
    if (!overview.items.length) return null;
    return (
      overview.items.find((item) => item.diagnosisKey === selectedKey) ??
      overview.items[0] ??
      null
    );
  }, [overview.items, selectedKey]);

  const otherIndustriesInSelectedRegion = useMemo(() => {
    if (!selectedItem) return [];
    const regionRec = regionRecordBySlug.get(selectedItem.regionSlug);
    if (!regionRec) return [];

    return regionRec.availableLeaves
      .filter((leafKey) => leafKey !== selectedItem.industryKey)
      .sort((a, b) => {
        const oa = featuredOrder.get(a) ?? 999;
        const ob = featuredOrder.get(b) ?? 999;
        return oa - ob || a.localeCompare(b);
      })
      .slice(0, 6)
      .map((leafKey) => ({
        key: leafKey,
        nameKo: industryNameByKey.get(leafKey) ?? leafKey,
        diagnosisKey: `${leafKey}--${selectedItem.regionSlug}`,
      }));
  }, [selectedItem, regionRecordBySlug, featuredOrder, industryNameByKey]);

  const sortedListItems = useMemo(() => {
    return [...overview.items].sort((a, b) => {
      if (metricMode === "divergence") {
        return (
          b.divergenceScore - a.divergenceScore ||
          b.opportunityScore - a.opportunityScore
        );
      }
      return (
        b.opportunityScore - a.opportunityScore ||
        b.divergenceScore - a.divergenceScore
      );
    });
  }, [overview.items, metricMode]);

  const handleSelectIndustry = async (industryKey: string) => {
    if (industryKey === selectedIndustry && !fetchError) return;
    setSelectedIndustry(industryKey);
    setFetchError(null);

    const cached = clientCacheRef.current.get(industryKey);
    if (cached) {
      setOverview(cached);
      setSelectedKey(cached.items[0]?.diagnosisKey ?? null);
      return;
    }

    setLoadingIndustry(industryKey);
    try {
      const res = await fetch(
        `/api/overview?industry=${encodeURIComponent(industryKey)}`,
      );
      const data = (await res.json()) as OverviewApiResponse & {
        error?: string;
      };
      if (!res.ok) {
        setFetchError(
          data.error ?? "업종 데이터를 불러오는 중 오류가 발생했습니다.",
        );
        return;
      }
      clientCacheRef.current.set(industryKey, data);
      setOverview(data);
      setSelectedKey(data.items[0]?.diagnosisKey ?? null);
    } catch {
      setFetchError("네트워크 오류로 업종 데이터를 불러오지 못했습니다.");
    } finally {
      setLoadingIndustry(null);
    }
  };

  const activeNotice = overview.notice ?? meta.notice;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0]">
      <SiteHeader
        weekStart={overview.weekStart ?? meta.weekStart}
        activePath="/"
        searchSlot={
          <RegionIndustrySearch
            regions={meta.regions}
            availableIndustries={meta.availableIndustries}
            featuredIndustryKeys={meta.featuredIndustries.map((f) => f.key)}
          />
        }
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Editorial Masthead Directly on Paper Ground (No Kicker, No Outer Card) */}
        <section className="space-y-4 border-b border-[#DCD7CD] pb-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#14161A] sm:text-[30px] sm:leading-tight">
                우리 동네, 해외 AI와 네이버 AI는 다르게 추천합니다
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#4A505A]">
                ChatGPT·Claude·Gemini·Google AI 개요와 네이버 AI 브리핑·AI탭의
                지역 추천 격차를 지도에서 비교하고, 인용 출처에 기반한 GEO 처방전을
                바로 확인하세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A505A]">
              <span className="font-data">
                전국{" "}
                <strong className="font-semibold text-[#14161A]">
                  {meta.activeRegionCount}
                </strong>
                개 지역 ·{" "}
                <strong className="font-semibold text-[#14161A]">
                  {meta.totalRegionalPairs.toLocaleString("ko-KR")}
                </strong>
                개 측정 상권
              </span>
              <span className="text-[#C8C3B8]" aria-hidden="true">
                |
              </span>
              <span className="font-data">
                주요 분석 상권{" "}
                <strong className="font-semibold text-[#14161A]">
                  {overview.sampleSize}곳
                </strong>{" "}
                / 전체 측정 {overview.totalAvailableRegions}곳
              </span>
            </div>
          </div>

          {/* Single-Row Scrollable Segmented Industry Selector */}
          <div
            role="tablist"
            aria-label="대표 업종 선택"
            className="scroll-x-clean -mx-4 flex flex-nowrap gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {meta.featuredIndustries.map((industry) => {
              const isActive = industry.key === selectedIndustry;
              const isBusy = loadingIndustry === industry.key;
              return (
                <button
                  key={industry.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={loadingIndustry !== null}
                  onClick={() => handleSelectIndustry(industry.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "border-[#14161A] bg-[#14161A] text-white"
                      : "border-[#DCD7CD] bg-white text-[#343A44] hover:border-[#14161A]/40 hover:bg-[#FAF8F4]"
                  } disabled:opacity-60`}
                >
                  <span>{industry.shortNameKo}</span>
                  {industry.publishedRegionCount ? (
                    <span
                      className={`font-data text-[11px] font-medium ${
                        isActive ? "text-[#CBD5E1]" : "text-[#6C727E]"
                      }`}
                    >
                      {isBusy ? "…" : `${industry.publishedRegionCount}`}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {activeNotice ? (
          <div
            role="status"
            className="rounded-lg border border-[#EED3AC] bg-[#FDF6EC] px-4 py-3 text-sm text-[#7D490B]"
          >
            {activeNotice}
          </div>
        ) : null}

        {fetchError ? (
          <div
            role="alert"
            className="rounded-lg border border-[#F2C3BF] bg-[#FDF2F1] px-4 py-3 text-sm text-[#A82721]"
          >
            {fetchError}
          </div>
        ) : null}

        {/* Main 2-Column Workspace: Map/List + Clinical Rx Summary Sheet */}
        <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.42fr)_minmax(0,0.98fr)]">
          {/* Left: Map / List Sheet */}
          <div className="min-w-0 rounded-xl border border-[#E4E0D8] bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold tracking-[-0.015em] text-[#14161A]">
                  {overview.industry.nameKo} 로컬 AI 지도
                </h2>
                <p className="mt-0.5 text-xs text-[#6C727E] tabular-nums">
                  주요 분석 상권 {overview.sampleSize}곳 기준 · 전체 측정{" "}
                  {overview.totalAvailableRegions}곳
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex rounded-lg border border-[#E4E0D8] bg-[#F1EFE9] p-0.5 text-xs font-semibold"
                  role="group"
                  aria-label="지도 색상 기준"
                >
                  <button
                    type="button"
                    onClick={() => setMetricMode("divergence")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      metricMode === "divergence"
                        ? "bg-white text-[#14161A] shadow-xs"
                        : "text-[#4A505A] hover:text-[#14161A]"
                    }`}
                  >
                    AI 맹점 지수
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricMode("opportunity")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      metricMode === "opportunity"
                        ? "bg-white text-[#14161A] shadow-xs"
                        : "text-[#4A505A] hover:text-[#14161A]"
                    }`}
                  >
                    공략 기회 지수
                  </button>
                </div>

                <div
                  className="inline-flex rounded-lg border border-[#E4E0D8] bg-[#F1EFE9] p-0.5 text-xs font-semibold"
                  role="group"
                  aria-label="보기 방식"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("map")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      viewMode === "map"
                        ? "bg-white text-[#14161A] shadow-xs"
                        : "text-[#4A505A] hover:text-[#14161A]"
                    }`}
                  >
                    지도
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      viewMode === "list"
                        ? "bg-white text-[#14161A] shadow-xs"
                        : "text-[#4A505A] hover:text-[#14161A]"
                    }`}
                  >
                    리스트
                  </button>
                </div>
              </div>
            </div>

            {loadingIndustry ? (
              <div className="space-y-3 rounded-xl border border-[#E4E0D8] bg-[#F7F5F0] p-6">
                <div className="h-4 w-40 animate-pulse rounded bg-[#E4E0D8]" />
                <div className="h-64 animate-pulse rounded-lg bg-[#EAE6DE]" />
              </div>
            ) : viewMode === "map" ? (
              <KoreaLocalMap
                items={overview.items}
                selectedKey={selectedItem?.diagnosisKey ?? null}
                metricMode={metricMode}
                onSelect={(key) => setSelectedKey(key)}
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-[#E4E0D8]">
                <table className="min-w-full divide-y divide-[#E4E0D8] text-sm">
                  <thead className="bg-[#F7F5F0] text-left text-xs font-semibold text-[#4A505A]">
                    <tr>
                      <th className="px-3 py-2.5">상권</th>
                      <th className="px-3 py-2.5 text-right">AI 맹점</th>
                      <th className="px-3 py-2.5 text-right">공략 기회</th>
                      <th className="px-3 py-2.5">해외 AI 1위</th>
                      <th className="px-3 py-2.5">네이버 AI 1위</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] bg-white">
                    {sortedListItems.map((item) => {
                      const isSelected =
                        item.diagnosisKey === selectedItem?.diagnosisKey;
                      const divStyle = getDivergenceStyle(item.divergenceLevel);
                      const oppStyle = getOpportunityStyle(
                        item.opportunityGrade,
                      );
                      return (
                        <tr
                          key={item.diagnosisKey}
                          onClick={() => setSelectedKey(item.diagnosisKey)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-[#F0F5FA]" : "hover:bg-[#FAF8F4]"
                          }`}
                        >
                          <td className="px-3 py-2.5 font-semibold text-[#14161A]">
                            {item.regionName}
                          </td>
                          <td className="px-3 py-2.5 text-right font-data">
                            <span
                              className={`inline-flex rounded border px-2 py-0.5 text-xs font-bold ${divStyle.badgeClass}`}
                            >
                              {item.divergenceScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-data">
                            <span
                              className={`inline-flex rounded border px-2 py-0.5 text-xs font-bold ${oppStyle.badgeClass}`}
                            >
                              {item.opportunityScore} ({item.opportunityGrade})
                            </span>
                          </td>
                          <td className="max-w-[140px] truncate px-3 py-2.5 text-xs text-[#343A44]">
                            {item.globalLeader ?? "-"}
                          </td>
                          <td className="max-w-[140px] truncate px-3 py-2.5 text-xs text-[#343A44]">
                            {item.domesticLeader ?? "-"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right: Editorial Clinical Rx Summary Sheet (Flat Hairline Divisions, Zero Nested Cards) */}
          <aside className="min-w-0 overflow-hidden rounded-xl border border-[#D8D3C8] bg-white">
            {selectedItem ? (
              <div className="divide-y divide-[#EFECE5]">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold tracking-[-0.02em] text-[#14161A]">
                      {selectedItem.regionName} · {selectedItem.industryName}
                    </h2>
                    <p className="mt-1 text-xs text-[#6C727E]">
                      {selectedItem.macroRegionLabelKo} 권역 · AI 추천 업체{" "}
                      <span className="font-data font-semibold text-[#14161A]">
                        {selectedItem.totalEntities}곳
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-[#F1EFE9] px-2 py-1 font-data text-[11px] font-semibold text-[#4A505A]">
                    Rx 요약
                  </span>
                </div>

                {/* Locked-Baseline 2-Column KPI Ledger */}
                <div className="grid grid-cols-2 divide-x divide-[#EFECE5]">
                  <div className="min-w-0 px-5 py-4">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="whitespace-nowrap text-xs font-semibold text-[#4A505A]">
                        AI 맹점 지수
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                          getDivergenceStyle(selectedItem.divergenceLevel)
                            .badgeClass
                        }`}
                      >
                        {selectedItem.divergenceLabelKo}
                      </span>
                    </div>
                    <p className="mt-2 font-data text-3xl font-bold tracking-tight text-[#14161A] sm:text-4xl">
                      {selectedItem.divergenceScore}
                      <span className="ml-1 text-xs font-normal text-[#6C727E]">
                        /100
                      </span>
                    </p>
                  </div>

                  <div className="min-w-0 px-5 py-4">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="whitespace-nowrap text-xs font-semibold text-[#4A505A]">
                        공략 기회 지수
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                          getOpportunityStyle(selectedItem.opportunityGrade)
                            .badgeClass
                        }`}
                      >
                        {selectedItem.opportunityGrade}등급
                      </span>
                    </div>
                    <p className="mt-2 font-data text-3xl font-bold tracking-tight text-[#14161A] sm:text-4xl">
                      {selectedItem.opportunityScore}
                      <span className="ml-1 text-xs font-normal text-[#6C727E]">
                        /100
                      </span>
                    </p>
                  </div>
                </div>

                {/* Global #1 vs Naver #1 Face-off Strip */}
                <div className="px-5 py-4">
                  <div className="mb-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#14161A]">
                      해외 AI vs 네이버 AI 1위 추천 충돌
                    </span>
                    {selectedItem.globalLeader &&
                    selectedItem.domesticLeader &&
                    selectedItem.globalLeader !== selectedItem.domesticLeader ? (
                      <span className="font-semibold text-[#A82721]">
                        1위 불일치
                      </span>
                    ) : (
                      <span className="font-semibold text-[#0F6E66]">
                        1위 일치
                      </span>
                    )}
                  </div>

                  <div className="relative grid grid-cols-2 overflow-hidden rounded-lg border border-[#E4E0D8]">
                    <div className="min-w-0 bg-[#F4F8FB] p-3 pr-4">
                      <p className="text-[11px] font-bold text-[#244A70]">
                        해외 AI 1위
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-[#14161A]">
                        {selectedItem.globalLeader ?? "데이터 없음"}
                      </p>
                      <p className="mt-1 text-[11px] text-[#4A505A]">
                        GPT · Claude · Gemini · Google
                      </p>
                    </div>

                    <div className="min-w-0 border-l border-[#E4E0D8] bg-[#F2FAF9] p-3 pl-4">
                      <p className="text-[11px] font-bold text-[#0F6E66]">
                        네이버 AI 1위
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-[#14161A]">
                        {selectedItem.domesticLeader ?? "데이터 없음"}
                      </p>
                      <p className="mt-1 text-[11px] text-[#4A505A]">
                        네이버 AI 브리핑 · AI탭
                      </p>
                    </div>

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D8D3C8] bg-white px-1.5 py-0.5 font-data text-[10px] font-bold text-[#14161A]"
                    >
                      VS
                    </span>
                  </div>
                </div>

                {/* Top Citation Channel Bar (Unified #244A70 Bar) */}
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#4A505A]">
                      최다 인용 출처 채널
                    </span>
                    <span className="font-semibold text-[#14161A]">
                      {selectedItem.topCitationChannelLabelKo ?? "집계 없음"}{" "}
                      {selectedItem.topCitationSharePct > 0 ? (
                        <span className="font-data font-bold text-[#244A70]">
                          {selectedItem.topCitationSharePct.toFixed(1)}%
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                    <div
                      className="h-full rounded-full bg-[#244A70] transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(4, selectedItem.topCitationSharePct))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Primary Actions (prefetch={false}) */}
                <div className="space-y-4 px-5 py-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Link
                      href={`/diagnose/${encodeURIComponent(selectedItem.diagnosisKey)}`}
                      prefetch={false}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#14161A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2B3038]"
                    >
                      <span>상세 진단 &amp; GEO 처방전</span>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      >
                        <path
                          d="M3.5 8h9m0 0-3.25-3.25M12.5 8l-3.25 3.25"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>
                    <Link
                      href={`/report/${encodeURIComponent(selectedItem.diagnosisKey)}`}
                      prefetch={false}
                      className="inline-flex items-center justify-center rounded-lg border border-[#D8D3C8] bg-white px-4 py-2.5 text-sm font-semibold text-[#14161A] transition-colors hover:bg-[#F7F5F0]"
                    >
                      1페이지 리포트
                    </Link>
                  </div>

                  {otherIndustriesInSelectedRegion.length > 0 ? (
                    <div className="pt-1">
                      <p className="mb-2 text-xs font-semibold text-[#6C727E]">
                        {selectedItem.shortRegionName} 다른 실존 업종
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {otherIndustriesInSelectedRegion.map((other) => (
                          <Link
                            key={other.diagnosisKey}
                            href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                            prefetch={false}
                            className="rounded-md border border-[#E4E0D8] bg-[#F7F5F0] px-2.5 py-1 text-xs font-medium text-[#343A44] transition-colors hover:border-[#14161A] hover:bg-white hover:text-[#14161A]"
                          >
                            {other.nameKo}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-[#6C727E]">
                표시할 상권 데이터가 없습니다.
              </div>
            )}
          </aside>
        </section>

        {/* Bottom Editorial TOP 5 Ledger (Single Crisp 2-Column Sheet) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-bold tracking-[-0.015em] text-[#14161A]">
              {overview.industry.nameKo} 주요 분석 상권 TOP 5
            </h2>
            <p className="font-data text-xs text-[#6C727E]">
              주요 분석 상권 {overview.sampleSize}곳 기준 · 전체 측정{" "}
              {overview.totalAvailableRegions}곳
            </p>
          </div>

          <div className="grid divide-y divide-[#E4E0D8] overflow-hidden rounded-xl border border-[#E4E0D8] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
            {/* TOP 5 Divergence */}
            <div className="min-w-0 p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#EFECE5] pb-2.5">
                <h3 className="text-sm font-bold text-[#14161A]">
                  해외·네이버 AI 맹점 TOP 5
                </h3>
                <span className="text-xs text-[#6C727E]">추천 격차 큰 순</span>
              </div>
              <ol className="divide-y divide-[#F1EFE9]">
                {overview.topDivergence.map((item, idx) => {
                  const style = getDivergenceStyle(item.divergenceLevel);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-[#FAF8F4]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-data text-xs font-bold text-[#6C727E]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#14161A]">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="truncate text-xs text-[#6C727E]">
                              해외 {item.globalLeader ?? "-"} vs 네이버{" "}
                              {item.domesticLeader ?? "-"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-2 py-0.5 font-data text-xs font-bold ${style.badgeClass}`}
                        >
                          {item.divergenceScore}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* TOP 5 Opportunity */}
            <div className="min-w-0 p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#EFECE5] pb-2.5">
                <h3 className="text-sm font-bold text-[#14161A]">
                  지금 공략할 빈틈 상권 TOP 5
                </h3>
                <span className="text-xs text-[#6C727E]">선두 미고착 순</span>
              </div>
              <ol className="divide-y divide-[#F1EFE9]">
                {overview.topOpportunity.map((item, idx) => {
                  const style = getOpportunityStyle(item.opportunityGrade);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-[#FAF8F4]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-data text-xs font-bold text-[#6C727E]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#14161A]">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="truncate text-xs text-[#6C727E]">
                              최다 인용:{" "}
                              {item.topCitationChannelLabelKo ?? "집계 없음"}{" "}
                              {item.topCitationSharePct > 0
                                ? `${item.topCitationSharePct.toFixed(1)}%`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded border px-2 py-0.5 font-data text-xs font-bold ${style.badgeClass}`}
                        >
                          {item.opportunityScore} ({item.opportunityGrade})
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
