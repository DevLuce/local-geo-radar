"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  KoreaLocalMap,
  type MapMetricMode,
} from "@/components/KoreaLocalMap";
import { QuickShopCheckBar } from "@/components/QuickShopCheckBar";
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
          data.error ?? "업종 데이터를 불러오지 못했어요. 잠시 후 다시 선택해 주세요.",
        );
        return;
      }
      clientCacheRef.current.set(industryKey, data);
      setOverview(data);
      setSelectedKey(data.items[0]?.diagnosisKey ?? null);
    } catch {
      setFetchError("인터넷 연결이 불안정해 업종 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoadingIndustry(null);
    }
  };

  const activeNotice = overview.notice ?? meta.notice;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
      <SiteHeader
        weekStart={overview.weekStart ?? meta.weekStart}
        activePath="/"
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-8 sm:px-6">
        {/* Top Action Hero: 3-Second Shop Check Bar */}
        <section className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#191F28] sm:text-[34px] sm:leading-[1.25]">
              우리 동네에서 AI가 우리 가게를 추천할까요?
            </h1>
            <p className="max-w-2xl text-[15px] leading-relaxed text-[#4E5968]">
              동네와 업종만 고르면 ChatGPT·Gemini 같은 해외 AI와 네이버 AI가
              어디를 추천하는지 3초 만에 확인하고, 바로 실행할 노출 전략까지
              알려드려요.
            </p>
          </div>

          <QuickShopCheckBar
            regions={meta.regions}
            availableIndustries={meta.availableIndustries}
            featuredIndustries={meta.featuredIndustries}
          />
        </section>

        {activeNotice ? (
          <div
            role="status"
            className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3.5 text-sm text-[#B45309]"
          >
            {activeNotice}
          </div>
        ) : null}

        {fetchError ? (
          <div
            role="alert"
            className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3.5 text-sm text-[#BE123C]"
          >
            {fetchError}
          </div>
        ) : null}

        {/* National KOSTAT Map Exploration Section */}
        <section className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                전국 주요 상권, 지도로 한눈에 둘러보기
              </h2>
              <p className="mt-1 text-sm text-[#6B7684]">
                대표 8개 업종을 바꿔 가며 지역별 AI 추천 차이와 공략 기회를
                비교해 보세요.
              </p>
            </div>
            <p className="font-data text-xs text-[#6B7684]">
              전국{" "}
              <strong className="font-semibold text-[#191F28]">
                {meta.activeRegionCount}
              </strong>
              개 지역 ·{" "}
              <strong className="font-semibold text-[#191F28]">
                {meta.totalRegionalPairs.toLocaleString("ko-KR")}
              </strong>
              개 상권
            </p>
          </div>

          {/* Single-Row Scrollable Segmented Industry Selector */}
          <div
            role="tablist"
            aria-label="대표 업종 선택"
            className="scroll-x-clean -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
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
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "border-[#191F28] bg-[#191F28] text-white"
                      : "border-[#E5E8EB] bg-white text-[#4E5968] hover:border-[#CBD5E1] hover:text-[#191F28]"
                  } disabled:opacity-60`}
                >
                  <span>{industry.shortNameKo}</span>
                  {industry.publishedRegionCount ? (
                    <span
                      className={`font-data text-[11px] font-medium ${
                        isActive ? "text-[#CBD5E1]" : "text-[#8B95A1]"
                      }`}
                    >
                      {isBusy ? "…" : `${industry.publishedRegionCount}`}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Main 2-Column Workspace: Map/List + Selected District Summary Sheet */}
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.42fr)_minmax(0,0.98fr)]">
            {/* Left: Map / List Sheet */}
            <div className="min-w-0 rounded-2xl border border-[#E5E8EB] bg-white p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold tracking-[-0.015em] text-[#191F28]">
                    {overview.industry.nameKo} AI 추천 지도
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B7684] tabular-nums">
                    주요 {overview.sampleSize}개 상권 비교 (전체{" "}
                    {overview.totalAvailableRegions}개 지역 중)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex rounded-xl bg-[#F2F4F7] p-1 text-xs font-semibold"
                    role="group"
                    aria-label="지도 색상 기준"
                  >
                    <button
                      type="button"
                      onClick={() => setMetricMode("divergence")}
                      className={`rounded-lg px-3 py-1.5 transition-colors ${
                        metricMode === "divergence"
                          ? "bg-white text-[#191F28] shadow-xs"
                          : "text-[#6B7684] hover:text-[#191F28]"
                      }`}
                    >
                      AI 추천 차이
                    </button>
                    <button
                      type="button"
                      onClick={() => setMetricMode("opportunity")}
                      className={`rounded-lg px-3 py-1.5 transition-colors ${
                        metricMode === "opportunity"
                          ? "bg-white text-[#191F28] shadow-xs"
                          : "text-[#6B7684] hover:text-[#191F28]"
                      }`}
                    >
                      공략 기회 점수
                    </button>
                  </div>

                  <div
                    className="inline-flex rounded-xl bg-[#F2F4F7] p-1 text-xs font-semibold"
                    role="group"
                    aria-label="보기 방식"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("map")}
                      className={`rounded-lg px-3 py-1.5 transition-colors ${
                        viewMode === "map"
                          ? "bg-white text-[#191F28] shadow-xs"
                          : "text-[#6B7684] hover:text-[#191F28]"
                      }`}
                    >
                      지도
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`rounded-lg px-3 py-1.5 transition-colors ${
                        viewMode === "list"
                          ? "bg-white text-[#191F28] shadow-xs"
                          : "text-[#6B7684] hover:text-[#191F28]"
                      }`}
                    >
                      리스트
                    </button>
                  </div>
                </div>
              </div>

              {loadingIndustry ? (
                <div className="space-y-3 rounded-2xl bg-[#F6F8FB] p-6">
                  <div className="h-4 w-40 animate-pulse rounded bg-[#E5E8EB]" />
                  <div className="h-64 animate-pulse rounded-xl bg-[#EAEDF1]" />
                </div>
              ) : viewMode === "map" ? (
                <KoreaLocalMap
                  items={overview.items}
                  selectedKey={selectedItem?.diagnosisKey ?? null}
                  metricMode={metricMode}
                  onSelect={(key) => setSelectedKey(key)}
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#EAEDF1]">
                  <table className="min-w-full divide-y divide-[#EAEDF1] text-sm">
                    <thead className="bg-[#F8FAFC] text-left text-xs font-semibold text-[#4E5968]">
                      <tr>
                        <th className="px-3.5 py-3">상권</th>
                        <th className="px-3.5 py-3 text-right">AI 추천 차이</th>
                        <th className="px-3.5 py-3 text-right">공략 기회</th>
                        <th className="px-3.5 py-3">해외 AI 1위</th>
                        <th className="px-3.5 py-3">네이버 AI 1위</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7] bg-white">
                      {sortedListItems.map((item) => {
                        const isSelected =
                          item.diagnosisKey === selectedItem?.diagnosisKey;
                        const divStyle = getDivergenceStyle(
                          item.divergenceLevel,
                        );
                        const oppStyle = getOpportunityStyle(
                          item.opportunityGrade,
                        );
                        return (
                          <tr
                            key={item.diagnosisKey}
                            onClick={() => setSelectedKey(item.diagnosisKey)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? "bg-[#EFF6FF]" : "hover:bg-[#F8FAFC]"
                            }`}
                          >
                            <td className="px-3.5 py-3 font-semibold text-[#191F28]">
                              {item.regionName}
                            </td>
                            <td className="px-3.5 py-3 text-right font-data">
                              <span
                                className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${divStyle.badgeClass}`}
                              >
                                {item.divergenceScore}
                              </span>
                            </td>
                            <td className="px-3.5 py-3 text-right font-data">
                              <span
                                className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${oppStyle.badgeClass}`}
                              >
                                {item.opportunityScore} ({item.opportunityGrade})
                              </span>
                            </td>
                            <td className="max-w-[140px] truncate px-3.5 py-3 text-xs text-[#4E5968]">
                              {item.globalLeader ?? "-"}
                            </td>
                            <td className="max-w-[140px] truncate px-3.5 py-3 text-xs text-[#4E5968]">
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

            {/* Right: Selected District Summary Sheet */}
            <aside className="min-w-0 overflow-hidden rounded-2xl border border-[#E5E8EB] bg-white">
              {selectedItem ? (
                <div className="divide-y divide-[#F2F4F7]">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3 px-6 py-5">
                    <div className="min-w-0">
                      <h3 className="text-xl font-bold tracking-[-0.02em] text-[#191F28]">
                        {selectedItem.regionName} · {selectedItem.industryName}
                      </h3>
                      <p className="mt-1 text-xs text-[#6B7684]">
                        {selectedItem.macroRegionLabelKo} 권역 · AI가 언급한 곳{" "}
                        <span className="font-data font-semibold text-[#191F28]">
                          {selectedItem.totalEntities}곳
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-[11px] font-semibold text-[#4E5968]">
                      선택 상권 요약
                    </span>
                  </div>

                  {/* Locked-Baseline 2-Column KPI Ledger */}
                  <div className="grid grid-cols-2 divide-x divide-[#F2F4F7]">
                    <div className="min-w-0 px-5 py-4 sm:px-6">
                      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-1.5">
                        <span className="whitespace-nowrap text-xs font-semibold text-[#4E5968]">
                          AI 추천 차이
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                            getDivergenceStyle(selectedItem.divergenceLevel)
                              .badgeClass
                          }`}
                        >
                          {selectedItem.divergenceLabelKo}
                        </span>
                      </div>
                      <p className="mt-2 font-data text-3xl font-bold tracking-tight text-[#191F28] sm:text-4xl">
                        {selectedItem.divergenceScore}
                        <span className="ml-1 text-xs font-normal text-[#8B95A1]">
                          /100
                        </span>
                      </p>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#6B7684]">
                        점수가 높을수록 해외 AI와 네이버 AI의 추천이 달라요.
                      </p>
                    </div>

                    <div className="min-w-0 px-5 py-4 sm:px-6">
                      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-1.5">
                        <span className="whitespace-nowrap text-xs font-semibold text-[#4E5968]">
                          공략 기회 점수
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                            getOpportunityStyle(selectedItem.opportunityGrade)
                              .badgeClass
                          }`}
                        >
                          {selectedItem.opportunityGrade}등급
                        </span>
                      </div>
                      <p className="mt-2 font-data text-3xl font-bold tracking-tight text-[#191F28] sm:text-4xl">
                        {selectedItem.opportunityScore}
                        <span className="ml-1 text-xs font-normal text-[#8B95A1]">
                          /100
                        </span>
                      </p>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#6B7684]">
                        등급이 높을수록 지금 추천 순위에 오르기 쉬워요.
                      </p>
                    </div>
                  </div>

                  {/* Global #1 (Blue) vs Naver #1 (Emerald) Face-off */}
                  <div className="px-6 py-5">
                    <div className="mb-3 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#191F28]">
                        해외 AI vs 네이버 AI 1위 비교
                      </span>
                      {selectedItem.globalLeader &&
                      selectedItem.domesticLeader &&
                      selectedItem.globalLeader !==
                        selectedItem.domesticLeader ? (
                        <span className="font-semibold text-[#BE123C]">
                          서로 다른 곳 추천
                        </span>
                      ) : (
                        <span className="font-semibold text-[#047857]">
                          같은 곳 추천
                        </span>
                      )}
                    </div>

                    <div className="relative grid grid-cols-2 gap-2.5">
                      <div className="min-w-0 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5">
                        <p className="whitespace-nowrap text-[11px] font-bold text-[#1D4ED8]">
                          ChatGPT·Gemini 등 1위
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-[#191F28] sm:text-sm">
                          {selectedItem.globalLeader ?? "데이터 없음"}
                        </p>
                        <p className="mt-1 text-[11px] text-[#3B6CB7]">
                          해외 AI 4곳 기준
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-3.5">
                        <p className="whitespace-nowrap text-[11px] font-bold text-[#047857]">
                          네이버 AI 1위
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-snug text-[#191F28] sm:text-sm">
                          {selectedItem.domesticLeader ?? "데이터 없음"}
                        </p>
                        <p className="mt-1 text-[11px] text-[#2A7B62]">
                          네이버 브리핑·AI탭
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E5E8EB] bg-white px-2 py-0.5 font-data text-[10px] font-bold text-[#4E5968]"
                      >
                        VS
                      </span>
                    </div>
                  </div>

                  {/* Top Citation Channel Bar */}
                  <div className="px-6 py-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#4E5968]">
                        AI가 가장 많이 참고한 곳
                      </span>
                      <span className="font-semibold text-[#191F28]">
                        {selectedItem.topCitationChannelLabelKo ??
                          "참고 출처 없음"}{" "}
                        {selectedItem.topCitationSharePct > 0 ? (
                          <span className="font-data font-bold text-[#2563EB]">
                            {selectedItem.topCitationSharePct.toFixed(1)}%
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(4, selectedItem.topCitationSharePct))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Primary Actions (prefetch={false}) */}
                  <div className="space-y-4 px-6 py-5">
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <Link
                        href={`/diagnose/${encodeURIComponent(selectedItem.diagnosisKey)}`}
                        prefetch={false}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <span>이 상권 자세히 보기</span>
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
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
                        className="inline-flex items-center justify-center rounded-xl bg-[#F2F4F7] px-4 py-3 text-sm font-semibold text-[#333D4B] transition-colors hover:bg-[#E5E8EB]"
                      >
                        1장 리포트 인쇄
                      </Link>
                    </div>

                    {otherIndustriesInSelectedRegion.length > 0 ? (
                      <div className="pt-1">
                        <p className="mb-2 text-xs font-semibold text-[#6B7684]">
                          {selectedItem.shortRegionName}의 다른 업종도 보기
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {otherIndustriesInSelectedRegion.map((other) => (
                            <Link
                              key={other.diagnosisKey}
                              href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                              prefetch={false}
                              className="rounded-lg border border-[#E5E8EB] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#4E5968] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
                <div className="flex h-64 items-center justify-center text-sm text-[#6B7684]">
                  보여드릴 상권 데이터가 아직 없어요.
                </div>
              )}
            </aside>
          </div>
        </section>

        {/* Bottom Editorial TOP 5 Ledger */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#191F28]">
              {overview.industry.nameKo} 주목할 상권 TOP 5
            </h2>
            <p className="font-data text-xs text-[#6B7684]">
              주요 {overview.sampleSize}개 상권 비교 (전체{" "}
              {overview.totalAvailableRegions}개 지역 중)
            </p>
          </div>

          <div className="grid divide-y divide-[#EAEDF1] overflow-hidden rounded-2xl border border-[#E5E8EB] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
            {/* TOP 5 Divergence */}
            <div className="min-w-0 p-6">
              <div className="mb-3 flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                <h3 className="text-sm font-bold text-[#191F28]">
                  해외·네이버 AI 추천이 가장 다른 곳 TOP 5
                </h3>
                <span className="text-xs text-[#6B7684]">차이가 큰 순</span>
              </div>
              <ol className="divide-y divide-[#F2F4F7]">
                {overview.topDivergence.map((item, idx) => {
                  const style = getDivergenceStyle(item.divergenceLevel);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 rounded-lg px-1.5 py-3 transition-colors hover:bg-[#F8FAFC]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-data text-xs font-bold text-[#8B95A1]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#191F28]">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#6B7684]">
                              해외 {item.globalLeader ?? "-"} vs 네이버{" "}
                              {item.domesticLeader ?? "-"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 font-data text-xs font-bold ${style.badgeClass}`}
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
            <div className="min-w-0 p-6">
              <div className="mb-3 flex items-center justify-between border-b border-[#F2F4F7] pb-3">
                <h3 className="text-sm font-bold text-[#191F28]">
                  지금 도전해 볼 만한 빈틈 상권 TOP 5
                </h3>
                <span className="text-xs text-[#6B7684]">기회 점수 높은 순</span>
              </div>
              <ol className="divide-y divide-[#F2F4F7]">
                {overview.topOpportunity.map((item, idx) => {
                  const style = getOpportunityStyle(item.opportunityGrade);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 rounded-lg px-1.5 py-3 transition-colors hover:bg-[#F8FAFC]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-data text-xs font-bold text-[#8B95A1]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#191F28]">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#6B7684]">
                              가장 많이 참고한 곳:{" "}
                              {item.topCitationChannelLabelKo ??
                                "참고 출처 없음"}{" "}
                              {item.topCitationSharePct > 0
                                ? `${item.topCitationSharePct.toFixed(1)}%`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 font-data text-xs font-bold ${style.badgeClass}`}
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
