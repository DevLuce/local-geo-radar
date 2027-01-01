"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  getDivergenceStyle,
  getOpportunityStyle,
  getPriorityStyle,
} from "@/components/score-styles";
import { CITATION_CHANNEL_LABELS } from "@/lib/analytics/citations";
import { classifyModelGroup } from "@/lib/analytics/divergence";
import type { DiagnoseApiResponse } from "@/lib/genrank/types";

interface DiagnoseClientProps {
  data: DiagnoseApiResponse;
}

function shortModelName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("naver") && lower.includes("briefing")) return "네이버 브리핑";
  if (lower.includes("naver") && lower.includes("tab")) return "네이버 AI탭";
  if (lower.includes("gpt")) return "ChatGPT";
  if (lower.includes("claude")) return "Claude";
  if (lower.includes("gemini")) return "Gemini";
  if (lower.includes("google") && lower.includes("overview")) {
    return "Google AI 개요";
  }
  return name;
}

export function DiagnoseClient({ data }: DiagnoseClientProps) {
  const { diagnosis, otherIndustriesInRegion, notice } = data;
  const [brandQuery, setBrandQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const diagnosisKey =
    diagnosis.diagnosisKey ??
    `${diagnosis.categoryKey}--${diagnosis.regionSlug ?? ""}`;

  const globalSnapshots = useMemo(
    () =>
      diagnosis.modelSnapshots.filter(
        (s) => classifyModelGroup(s.model) === "global",
      ),
    [diagnosis.modelSnapshots],
  );

  const domesticSnapshots = useMemo(
    () =>
      diagnosis.modelSnapshots.filter(
        (s) => classifyModelGroup(s.model) === "domestic",
      ),
    [diagnosis.modelSnapshots],
  );

  const orderedSnapshots = useMemo(
    () => [...globalSnapshots, ...domesticSnapshots],
    [globalSnapshots, domesticSnapshots],
  );

  // Map modelId -> (entityId -> entry)
  const modelRankLookup = useMemo(() => {
    const outer = new Map<
      string,
      Map<string, { rank: number; mentions?: number; trials?: number }>
    >();
    for (const snap of orderedSnapshots) {
      const inner = new Map<
        string,
        { rank: number; mentions?: number; trials?: number }
      >();
      for (const entry of snap.rankings) {
        inner.set(entry.id, {
          rank: entry.rank,
          mentions: entry.mentions,
          trials: entry.trials,
        });
      }
      outer.set(snap.model.modelId, inner);
    }
    return outer;
  }, [orderedSnapshots]);

  const displayedRankings = useMemo(
    () => diagnosis.rankings.slice(0, 15),
    [diagnosis.rankings],
  );

  const normalizedQuery = brandQuery.trim().toLowerCase();
  const matchedIds = useMemo(() => {
    if (normalizedQuery.length < 1) return new Set<string>();
    const ids = new Set<string>();
    for (const entity of displayedRankings) {
      if (entity.name.toLowerCase().includes(normalizedQuery)) {
        ids.add(entity.id);
      }
    }
    return ids;
  }, [displayedRankings, normalizedQuery]);

  const isBrandNotFound =
    normalizedQuery.length >= 2 && matchedIds.size === 0;

  const divStyle = getDivergenceStyle(diagnosis.divergence.level);
  const oppStyle = getOpportunityStyle(diagnosis.opportunity.grade);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader weekStart={diagnosis.weekStart} activePath="/diagnose" />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Top Navigation & Actions Bar */}
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href="/"
                className="font-semibold text-slate-600 hover:text-slate-900"
              >
                ← 지도로 돌아가기
              </Link>
              <span className="text-slate-300">|</span>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 tabular-nums">
                기준 주간 {diagnosis.weekStart}
              </span>
              {diagnosis.methodologyVersion ? (
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600 tabular-nums">
                  GenRank v{diagnosis.methodologyVersion}
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
              {diagnosis.categoryName} AI 상권 진단
            </h1>
            {diagnosis.questionText ? (
              <p className="text-sm text-slate-600">
                실측 대표 질문:{" "}
                <span className="font-semibold text-slate-800">
                  &ldquo;{diagnosis.questionText}&rdquo;
                </span>
                {diagnosis.windowFromWeek && diagnosis.windowToWeek ? (
                  <span className="ml-2 text-xs text-slate-500 tabular-nums">
                    (4주 집계: {diagnosis.windowFromWeek} ~{" "}
                    {diagnosis.windowToWeek})
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/report/${encodeURIComponent(diagnosisKey)}`}
              prefetch={false}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              1페이지 A4 리포트
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              {copied ? "링크 복사됨 ✓" : "링크 복사"}
            </button>
          </div>
        </section>

        {notice ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {notice}
          </div>
        ) : null}

        {/* 3 KPI Summary Cards */}
        <section className="grid gap-4 md:grid-cols-3">
          {/* Card 1: Divergence */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                AI 맹점 지수
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold ${divStyle.badgeClass}`}
              >
                {diagnosis.divergence.labelKo}
              </span>
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
              {diagnosis.divergence.score}
              <span className="ml-1 text-base font-normal text-slate-400">
                / 100
              </span>
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {diagnosis.divergence.badgeText ??
                "해외 AI 그룹(4) vs 국내 네이버 AI 그룹(2) 상위 5개 추천 괴리"}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
              <div>
                <p className="text-[11px] font-semibold text-blue-700">
                  해외 AI 1위
                </p>
                <p className="truncate font-semibold text-slate-900">
                  {diagnosis.divergence.globalTop5[0]?.name ?? "-"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-emerald-700">
                  네이버 AI 1위
                </p>
                <p className="truncate font-semibold text-slate-900">
                  {diagnosis.divergence.domesticTop5[0]?.name ?? "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Opportunity */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                공략 기회 지수
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold ${oppStyle.badgeClass}`}
              >
                {diagnosis.opportunity.grade}등급
              </span>
            </div>
            <p className="mt-2 text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
              {diagnosis.opportunity.score}
              <span className="ml-1 text-base font-normal text-slate-400">
                / 100
              </span>
            </p>
            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
              {[
                {
                  label: "선두 경합도 (40%)",
                  value: diagnosis.opportunity.components.ciOverlapScore,
                },
                {
                  label: "모델 1위 분산도 (35%)",
                  value: diagnosis.opportunity.components.volatilityScore,
                },
                {
                  label: "비독점도 (25%)",
                  value: diagnosis.opportunity.components.fragmentationScore,
                },
              ].map((sub) => (
                <div key={sub.label} className="space-y-0.5">
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>{sub.label}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {sub.value}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${oppStyle.barClass}`}
                      style={{ width: `${sub.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Top Citation Channels */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                핵심 인용 출처 TOP 3
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                총 {diagnosis.citations.totalCount}건 인용
              </span>
            </div>
            {diagnosis.citations.topChannels.length > 0 ? (
              <div className="mt-3 space-y-3">
                {diagnosis.citations.topChannels.slice(0, 3).map((ch) => (
                  <div key={ch.channel} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {ch.labelKo}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {ch.sharePct.toFixed(1)}% ({ch.count}건)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-800"
                        style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">
                이번 회차 응답에서 수집된 인용 출처가 없습니다.
              </p>
            )}
          </div>
        </section>

        {/* Section 1: Global (4) vs Naver (2) AI Recommendation Matrix */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                1. 해외 AI (4) vs 네이버 AI (2) 추천 매트릭스
              </h2>
              <p className="text-xs text-slate-500">
                최근 4주 실측 집계 기준 상위 추천 업체와 각 AI 모델별 순위·언급 빈도를
                비교합니다.
              </p>
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="brand-highlight-input" className="sr-only">
                우리 상호명 하이라이트 검색
              </label>
              <input
                id="brand-highlight-input"
                type="search"
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
                placeholder="우리 상호명 하이라이트 검색..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {isBrandNotFound ? (
            <div
              role="status"
              className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
            >
              &ldquo;{brandQuery.trim()}&rdquo; 상위권 미노출 확인 → 아래 우선 GEO
              처방을 적용해 AI 답변 인용 출처와 구조화 정보를 보강하세요.
            </div>
          ) : null}

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs">
                  <th
                    rowSpan={2}
                    className="bg-slate-50 px-3 py-2.5 text-left font-bold text-slate-700"
                  >
                    순위 · 업체명
                  </th>
                  <th
                    rowSpan={2}
                    className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-right font-bold text-slate-700"
                  >
                    종합 언급률
                  </th>
                  {globalSnapshots.length > 0 ? (
                    <th
                      colSpan={globalSnapshots.length}
                      className="border-r border-slate-200 bg-blue-50/80 px-3 py-2 text-center font-bold text-blue-900"
                    >
                      해외 AI 그룹 ({globalSnapshots.length})
                    </th>
                  ) : null}
                  {domesticSnapshots.length > 0 ? (
                    <th
                      colSpan={domesticSnapshots.length}
                      className="bg-emerald-50/80 px-3 py-2 text-center font-bold text-emerald-900"
                    >
                      국내 네이버 AI 그룹 ({domesticSnapshots.length})
                    </th>
                  ) : null}
                </tr>
                <tr className="border-b border-slate-200 text-[11px] font-semibold">
                  {globalSnapshots.map((snap, idx) => (
                    <th
                      key={snap.model.modelId}
                      className={`bg-blue-50/40 px-2.5 py-2 text-center text-blue-900 ${
                        idx === globalSnapshots.length - 1
                          ? "border-r border-slate-200"
                          : ""
                      }`}
                    >
                      <div>{shortModelName(snap.model.name)}</div>
                      {snap.model.weight ? (
                        <div className="font-normal text-blue-700/80 tabular-nums">
                          가중치 {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                  {domesticSnapshots.map((snap) => (
                    <th
                      key={snap.model.modelId}
                      className="bg-emerald-50/40 px-2.5 py-2 text-center text-emerald-900"
                    >
                      <div>{shortModelName(snap.model.name)}</div>
                      {snap.model.weight ? (
                        <div className="font-normal text-emerald-700/80 tabular-nums">
                          가중치 {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {displayedRankings.map((entity) => {
                  const isHighlighted = matchedIds.has(entity.id);
                  return (
                    <tr
                      key={entity.id}
                      className={
                        isHighlighted
                          ? "bg-amber-50 font-semibold ring-1 ring-inset ring-amber-300"
                          : "hover:bg-slate-50"
                      }
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-900">
                        <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded bg-slate-100 text-xs font-bold text-slate-700 tabular-nums">
                          {entity.rank}
                        </span>
                        <span className="font-semibold">{entity.name}</span>
                      </td>
                      <td className="whitespace-nowrap border-r border-slate-200 px-3 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                        {typeof entity.inclusionRatePct === "number"
                          ? `${entity.inclusionRatePct.toFixed(1)}%`
                          : "-"}
                      </td>
                      {orderedSnapshots.map((snap, idx) => {
                        const cell = modelRankLookup
                          .get(snap.model.modelId)
                          ?.get(entity.id);
                        const isGroupBoundary =
                          idx === globalSnapshots.length - 1 &&
                          domesticSnapshots.length > 0;
                        return (
                          <td
                            key={snap.model.modelId}
                            className={`whitespace-nowrap px-2.5 py-2.5 text-center tabular-nums ${
                              isGroupBoundary ? "border-r border-slate-200" : ""
                            }`}
                          >
                            {cell ? (
                              <div className="inline-flex flex-col items-center">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                                    cell.rank === 1
                                      ? "bg-slate-900 text-white"
                                      : cell.rank <= 3
                                        ? "bg-slate-200 text-slate-900"
                                        : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  #{cell.rank}
                                </span>
                                {typeof cell.mentions === "number" &&
                                typeof cell.trials === "number" ? (
                                  <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                                    {cell.mentions}/{cell.trials}회
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Citation Reverse-Engineering & Deterministic GEO Prescriptions */}
        <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.37fr)]">
          {/* Left: Citation Channel Chart */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              2. AI 인용 출처 채널 분포
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              6개 AI 모델 응답별 고유 도메인 기준 집계(총{" "}
              {diagnosis.citations.totalCount}건)입니다.
            </p>

            <div className="mt-4 space-y-3">
              {diagnosis.citations.topChannels.length > 0 ? (
                diagnosis.citations.topChannels.map((ch) => (
                  <div key={ch.channel} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {ch.labelKo}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {ch.sharePct.toFixed(1)}% ({ch.count}건)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-700"
                        style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                      />
                    </div>
                    {ch.topDomains.length > 0 ? (
                      <p className="truncate text-[11px] text-slate-500">
                        주요 도메인:{" "}
                        {ch.topDomains
                          .slice(0, 3)
                          .map((d) => `${d.domain}(${d.count})`)
                          .join(", ")}
                      </p>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">
                  수집된 인용 도메인이 없습니다.
                </p>
              )}
            </div>
          </div>

          {/* Right: Deterministic GEO Prescriptions */}
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  결정론적 GEO 실행 처방전 ({diagnosis.prescriptions.length}건)
                </h2>
                <p className="text-xs text-slate-500">
                  외부 LLM 생성 없이 100% GenRank 실측 지표와 규칙 엔진(R1~R6)으로
                  산출된 실행 과제입니다.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {diagnosis.prescriptions.map((rx, idx) => {
                const pStyle = getPriorityStyle(rx.priority);
                return (
                  <article
                    key={rx.id}
                    className={`rounded-xl border border-slate-200 border-l-4 ${pStyle.borderClass} bg-slate-50/50 p-4`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${pStyle.badgeClass}`}
                      >
                        {rx.badgeKo}
                      </span>
                      <span className="text-xs font-bold text-slate-500 tabular-nums">
                        {idx + 1}순위 · {rx.ruleId}
                      </span>
                      {rx.isFallback ? (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          상위 채널·질문 보충
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {rx.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">{rx.rationale}</p>

                    <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                      {rx.actions.map((action) => (
                        <li key={action} className="flex items-start gap-2">
                          <span
                            className="mt-0.5 text-slate-400"
                            aria-hidden="true"
                          >
                            ▪
                          </span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>

                    {rx.exampleQuestions.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5">
                        <span className="text-[11px] font-semibold text-slate-500">
                          실측 공략 질문:
                        </span>
                        {rx.exampleQuestions.map((q) => (
                          <span
                            key={q}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            &ldquo;{q}&rdquo;
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Full-Width Real Cited URLs Card (balanced grid, zero vertical whitespace) */}
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="text-base font-bold text-slate-900">
              실제 AI 인용 페이지 목록 (상위 {diagnosis.topCitedUrls?.length ?? 0}건)
            </h2>
            <p className="text-xs text-slate-500">
              위 채널 비중은 모델별 고유 도메인 기준이며, 아래는 실제 인용된 개별 URL
              페이지입니다.
            </p>
          </div>
          {diagnosis.topCitedUrls && diagnosis.topCitedUrls.length > 0 ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {diagnosis.topCitedUrls.map((cited) => (
                <li
                  key={cited.url}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                          {CITATION_CHANNEL_LABELS[cited.channel]}
                        </span>
                        <span className="truncate text-slate-500">
                          {cited.domain}
                        </span>
                      </div>
                      <a
                        href={cited.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 block truncate text-xs font-medium text-blue-700 hover:underline"
                      >
                        {cited.title}
                      </a>
                    </div>
                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200 tabular-nums">
                      {cited.count}개 모델
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              인용 URL 데이터가 제공되지 않았습니다.
            </p>
          )}
        </section>

        {/* Bottom: Other Industries in Region + Formula Transparency */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">
              {diagnosis.regionName ?? "이 지역"} 다른 실존 업종 진단
            </h3>
            {otherIndustriesInRegion.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {otherIndustriesInRegion.map((other) => (
                  <Link
                    key={other.diagnosisKey}
                    href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                    prefetch={false}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-white hover:text-slate-900"
                  >
                    {other.nameKo} 진단 보기 →
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                같은 지역의 다른 측정 업종 정보가 없습니다.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                적용 수식 및 폴백 투명성 안내
              </h3>
              <Link
                href="/methodology"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                전체 방법론 보기 →
              </Link>
            </div>
            <ul className="mt-2.5 space-y-1 text-xs text-slate-600">
              {diagnosis.formulaNotes.map((note) => (
                <li key={note}>· {note}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
