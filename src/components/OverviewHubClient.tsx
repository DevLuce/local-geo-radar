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
    <div className="flex min-h-screen flex-col bg-slate-50">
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
        {/* Hero strip */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                  GenRank API v2 실시간 연동
                </span>
                <span className="tabular-nums">
                  전국 {meta.activeRegionCount}개 지역 ·{" "}
                  {meta.totalRegionalPairs.toLocaleString("ko-KR")}개 측정 상권
                </span>
                {overview.weekStart ? (
                  <span className="tabular-nums">
                    · 기준 주간 {overview.weekStart}
                  </span>
                ) : null}
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                우리 동네 AI 맹점 지도 &amp; GEO 실행 처방전
              </h1>
              <p className="max-w-2xl text-sm text-slate-600">
                해외 AI(ChatGPT·Claude·Gemini·Google AI Overviews)와 국내 네이버
                AI(브리핑·AI탭)의 지역 추천 격차를 지도에서 즉시 비교하고, 인용 출처
                기반 GEO 실행 처방전을 확인하세요.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 tabular-nums">
                표시 표본: 주요 분석 상권 {overview.sampleSize}곳 / 전체 측정{" "}
                {overview.totalAvailableRegions}곳
              </span>
              <Link
                href="/methodology"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                지표 산출 근거 ?
              </Link>
            </div>
          </div>

          {/* Industry Filter Tabs */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="mb-2.5 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-semibold text-slate-700">
                대표 업종 선택 (API 실존 업종)
              </span>
              <span>업종을 선택하면 해당 업종의 주요 상권 지도가 갱신됩니다</span>
            </div>
            <div
              role="tablist"
              aria-label="대표 업종 선택"
              className="flex flex-wrap gap-2"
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
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors ${
                      isActive
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    } disabled:opacity-60`}
                  >
                    <span>{industry.shortNameKo}</span>
                    {industry.publishedRegionCount ? (
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          isActive ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        {isBusy ? "조회중" : `${industry.publishedRegionCount}곳`}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {activeNotice ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {activeNotice}
          </div>
        ) : null}

        {fetchError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {fetchError}
          </div>
        ) : null}

        {/* Main 2-Column Interactive Map + 3-Second Summary Card */}
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
          {/* Left: Map / List Panel */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {overview.industry.nameKo} · 주요 분석 상권 지도
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  주요 분석 상권 {overview.sampleSize}곳 기준 · 전체 측정{" "}
                  {overview.totalAvailableRegions}곳 중 대표 지역
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Metric Toggle */}
                <div
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
                  role="group"
                  aria-label="지도 색상 기준"
                >
                  <button
                    type="button"
                    onClick={() => setMetricMode("divergence")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      metricMode === "divergence"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    AI 맹점 지수
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricMode("opportunity")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      metricMode === "opportunity"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    공략 기회 지수
                  </button>
                </div>

                {/* View Mode Toggle */}
                <div
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
                  role="group"
                  aria-label="보기 방식"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("map")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      viewMode === "map"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    지도
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`rounded-md px-2.5 py-1.5 transition-colors ${
                      viewMode === "list"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    리스트
                  </button>
                </div>
              </div>
            </div>

            {loadingIndustry ? (
              <div className="flex h-80 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
                실시간 GenRank 데이터를 집계하는 중입니다...
              </div>
            ) : viewMode === "map" ? (
              <KoreaLocalMap
                items={overview.items}
                selectedKey={selectedItem?.diagnosisKey ?? null}
                metricMode={metricMode}
                onSelect={(key) => setSelectedKey(key)}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">상권</th>
                      <th className="px-3 py-2.5 text-right">AI 맹점</th>
                      <th className="px-3 py-2.5 text-right">공략 기회</th>
                      <th className="px-3 py-2.5">해외 AI 1위</th>
                      <th className="px-3 py-2.5">네이버 AI 1위</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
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
                            isSelected ? "bg-blue-50/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="px-3 py-2.5 font-semibold text-slate-900">
                            {item.regionName}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${divStyle.badgeClass}`}
                            >
                              {item.divergenceScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${oppStyle.badgeClass}`}
                            >
                              {item.opportunityScore} ({item.opportunityGrade})
                            </span>
                          </td>
                          <td className="max-w-[140px] truncate px-3 py-2.5 text-xs text-slate-700">
                            {item.globalLeader ?? "-"}
                          </td>
                          <td className="max-w-[140px] truncate px-3 py-2.5 text-xs text-slate-700">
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

          {/* Right: 3-Second Selected Region Summary Card */}
          <aside className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            {selectedItem ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      선택 상권 3초 요약 · {selectedItem.macroRegionLabelKo}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-slate-900">
                      {selectedItem.regionName} · {selectedItem.industryName}
                    </h2>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 tabular-nums">
                    추천 업체 {selectedItem.totalEntities}곳
                  </span>
                </div>

                {/* 2 Primary Scores */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600">
                      <span className="whitespace-nowrap font-semibold">
                        AI 맹점 지수
                      </span>
                      <span
                        className={`whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-bold ${
                          getDivergenceStyle(selectedItem.divergenceLevel)
                            .badgeClass
                        }`}
                      >
                        {selectedItem.divergenceLabelKo}
                      </span>
                    </div>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {selectedItem.divergenceScore}
                      <span className="ml-1 text-sm font-normal text-slate-400">
                        / 100
                      </span>
                    </p>
                  </div>

                  <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600">
                      <span className="whitespace-nowrap font-semibold">
                        공략 기회 지수
                      </span>
                      <span
                        className={`whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-bold ${
                          getOpportunityStyle(selectedItem.opportunityGrade)
                            .badgeClass
                        }`}
                      >
                        {selectedItem.opportunityGrade}등급
                      </span>
                    </div>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {selectedItem.opportunityScore}
                      <span className="ml-1 text-sm font-normal text-slate-400">
                        / 100
                      </span>
                    </p>
                  </div>
                </div>

                {/* Global #1 vs Naver #1 Contrast */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex min-w-0 flex-col justify-between rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                    <p className="text-[11px] font-semibold text-blue-800">
                      해외 AI 그룹 1위
                    </p>
                    <p className="mt-1 truncate text-sm font-bold text-slate-900" title={selectedItem.globalLeader ?? undefined}>
                      {selectedItem.globalLeader ?? "데이터 없음"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-blue-700/80">
                      해외 4개 AI 모델
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                    <p className="text-[11px] font-semibold text-emerald-800">
                      네이버 AI 그룹 1위
                    </p>
                    <p className="mt-1 truncate text-sm font-bold text-slate-900" title={selectedItem.domesticLeader ?? undefined}>
                      {selectedItem.domesticLeader ?? "데이터 없음"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-emerald-700/80">
                      네이버 브리핑 · AI탭
                    </p>
                  </div>
                </div>

                {/* Top Citation Channel */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">
                      최다 인용 출처 채널
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {selectedItem.topCitationChannelLabelKo ?? "집계 없음"}{" "}
                      {selectedItem.topCitationSharePct > 0
                        ? `${selectedItem.topCitationSharePct.toFixed(1)}%`
                        : ""}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-900 transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(4, selectedItem.topCitationSharePct))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Primary CTA Buttons (prefetch={false} for quota protection) */}
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href={`/diagnose/${encodeURIComponent(selectedItem.diagnosisKey)}`}
                    prefetch={false}
                    className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                  >
                    상세 진단 &amp; 처방전 보기 →
                  </Link>
                  <Link
                    href={`/report/${encodeURIComponent(selectedItem.diagnosisKey)}`}
                    prefetch={false}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    1페이지 리포트
                  </Link>
                </div>

                {/* Same-region other industries chips */}
                {otherIndustriesInSelectedRegion.length > 0 ? (
                  <div className="border-t border-slate-100 pt-4">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      {selectedItem.shortRegionName} 다른 실존 업종 바로가기
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {otherIndustriesInSelectedRegion.map((other) => (
                        <Link
                          key={other.diagnosisKey}
                          href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                          prefetch={false}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-white hover:text-slate-900"
                        >
                          {other.nameKo} →
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                표시할 상권 데이터가 없습니다.
              </div>
            )}
          </aside>
        </section>

        {/* Bottom TOP 5 Rankings (Explicit Sample Scope) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {overview.industry.nameKo} 주요 분석 상권 기준 TOP 5
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              주요 분석 상권 {overview.sampleSize}곳 기준 · 전체 측정{" "}
              {overview.totalAvailableRegions}곳
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* TOP 5 Divergence */}
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  해외·네이버 AI 맹점 TOP 5
                </h3>
                <span className="text-xs text-slate-500">
                  추천 격차가 큰 상권 순
                </span>
              </div>
              <ol className="divide-y divide-slate-100">
                {overview.topDivergence.map((item, idx) => {
                  const style = getDivergenceStyle(item.divergenceLevel);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-slate-50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700 tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              해외 {item.globalLeader ?? "-"} vs 네이버{" "}
                              {item.domesticLeader ?? "-"}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums ${style.badgeClass}`}
                        >
                          {item.divergenceScore}점
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* TOP 5 Opportunity */}
            <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  지금 공략할 빈틈 상권 TOP 5
                </h3>
                <span className="text-xs text-slate-500">
                  선두 미고착·분산도 높은 순
                </span>
              </div>
              <ol className="divide-y divide-slate-100">
                {overview.topOpportunity.map((item, idx) => {
                  const style = getOpportunityStyle(item.opportunityGrade);
                  return (
                    <li key={item.diagnosisKey}>
                      <Link
                        href={`/diagnose/${encodeURIComponent(item.diagnosisKey)}`}
                        prefetch={false}
                        className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-slate-50"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700 tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {item.regionName} · {item.industryName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              최다 인용:{" "}
                              {item.topCitationChannelLabelKo ?? "집계 없음"}{" "}
                              {item.topCitationSharePct > 0
                                ? `${item.topCitationSharePct.toFixed(1)}%`
                                : ""}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums ${style.badgeClass}`}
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
