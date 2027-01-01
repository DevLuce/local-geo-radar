"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RegionIndustrySearch } from "@/components/RegionIndustrySearch";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  getDivergenceStyle,
  getOpportunityStyle,
  getPriorityStyle,
} from "@/components/score-styles";
import { CITATION_CHANNEL_LABELS } from "@/lib/analytics/citations";
import { classifyModelGroup } from "@/lib/analytics/divergence";
import { evaluateShopExposure } from "@/lib/analytics/shop-check";
import type { DiagnoseApiResponse, MetaApiResponse } from "@/lib/genrank/types";

interface DiagnoseClientProps {
  data: DiagnoseApiResponse;
  meta?: MetaApiResponse | null;
  initialShop?: string;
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

export function DiagnoseClient({
  data,
  meta,
  initialShop = "",
}: DiagnoseClientProps) {
  const { diagnosis, otherIndustriesInRegion, notice } = data;
  const [brandQuery, setBrandQuery] = useState(initialShop);
  const [copied, setCopied] = useState(false);

  const diagnosisKey =
    diagnosis.diagnosisKey ??
    `${diagnosis.categoryKey}--${diagnosis.regionSlug ?? ""}`;

  // Sync ?shop= query param without triggering server re-fetches
  useEffect(() => {
    const url = new URL(window.location.href);
    const trimmed = brandQuery.trim();
    if (trimmed) {
      url.searchParams.set("shop", trimmed);
    } else {
      url.searchParams.delete("shop");
    }
    window.history.replaceState(null, "", url.toString());
  }, [brandQuery]);

  const reportHref = useMemo(() => {
    const base = `/report/${encodeURIComponent(diagnosisKey)}`;
    const trimmed = brandQuery.trim();
    return trimmed ? `${base}?target=${encodeURIComponent(trimmed)}` : base;
  }, [diagnosisKey, brandQuery]);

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

  const shopSummary = useMemo(
    () => evaluateShopExposure(diagnosis, brandQuery),
    [diagnosis, brandQuery],
  );

  const matchedIds = useMemo(() => {
    const normalized = brandQuery.trim().toLowerCase();
    if (normalized.length < 1) return new Set<string>();
    const ids = new Set<string>(shopSummary.matchedIds);
    for (const entity of displayedRankings) {
      if (entity.name.toLowerCase().includes(normalized)) {
        ids.add(entity.id);
      }
    }
    return ids;
  }, [brandQuery, shopSummary.matchedIds, displayedRankings]);

  const firstAction = diagnosis.prescriptions[0] ?? null;
  const firstActionStyle = firstAction
    ? getPriorityStyle(firstAction.priority)
    : null;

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
    <div className="flex min-h-screen flex-col bg-[#F7F5F0]">
      <SiteHeader
        weekStart={diagnosis.weekStart}
        activePath="/diagnose"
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

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {/* Editorial Masthead */}
        <section className="flex flex-col gap-4 border-b border-[#DCD7CD] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#14161A] sm:text-3xl">
              {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
              {diagnosis.categoryName} AI 상권 진단
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4A505A]">
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-semibold text-[#14161A] hover:underline"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    d="M10.5 3.5 6 8l4.5 4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>지도로 돌아가기</span>
              </Link>
              <span className="text-[#C8C3B8]" aria-hidden="true">
                |
              </span>
              {diagnosis.questionText ? (
                <span>
                  실제 조사 질문{" "}
                  <strong className="font-semibold text-[#14161A]">
                    &ldquo;{diagnosis.questionText}&rdquo;
                  </strong>
                </span>
              ) : null}
              {diagnosis.windowFromWeek && diagnosis.windowToWeek ? (
                <span className="font-data text-[#6C727E]">
                  ({diagnosis.windowFromWeek} ~ {diagnosis.windowToWeek})
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={reportHref}
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14161A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2B3038]"
            >
              <span>1페이지 인쇄 리포트</span>
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded-lg border border-[#D8D3C8] bg-white px-4 py-2 text-sm font-semibold text-[#14161A] transition-colors hover:bg-[#FAF8F4]"
            >
              {copied ? "링크를 복사했어요" : "링크 복사"}
            </button>
          </div>
        </section>

        {notice ? (
          <div
            role="status"
            className="rounded-lg border border-[#EED3AC] bg-[#FDF6EC] px-4 py-3 text-sm text-[#7D490B]"
          >
            {notice}
          </div>
        ) : null}

        {/* 1. ACTION-FIRST TOP CONCLUSION: Shop Diagnosis Result + #1 First Action */}
        <section className="grid divide-y divide-[#E4E0D8] overflow-hidden rounded-xl border border-[#D8D3C8] bg-white lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)] lg:divide-x lg:divide-y-0">
          {/* Left: Shop Exposure Verdict & Live Input */}
          <div className="min-w-0 space-y-4 p-5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold tracking-[-0.015em] text-[#14161A]">
                우리 가게 진단 결과
              </h2>
              <div className="w-full sm:w-64">
                <label htmlFor="top-shop-check-input" className="sr-only">
                  우리 가게 이름으로 순위 확인
                </label>
                <input
                  id="top-shop-check-input"
                  type="search"
                  value={brandQuery}
                  onChange={(e) => setBrandQuery(e.target.value)}
                  placeholder="우리 가게 이름 입력 (예: 강남레옹치과)"
                  className="w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 py-2 text-xs text-[#14161A] placeholder:text-[#6C727E] focus:border-[#14161A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {shopSummary.status === "found" && shopSummary.matchedEntity ? (
              <div className="space-y-3.5">
                <div className="rounded-lg border border-[#BEDCD7] bg-[#F2FAF9] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0F6E66] px-2 py-0.5 text-[11px] font-bold text-white">
                      추천 목록 확인 · 전체 #{shopSummary.matchedEntity.rank}위
                    </span>
                    {typeof shopSummary.matchedEntity.inclusionRatePct ===
                    "number" ? (
                      <span className="font-data text-xs font-semibold text-[#0D5B54]">
                        전체 추천 비율{" "}
                        {shopSummary.matchedEntity.inclusionRatePct.toFixed(1)}%
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-base font-bold leading-snug text-[#14161A]">
                    {shopSummary.headlineKo}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#343A44]">
                    {shopSummary.detailKo}
                  </p>
                </div>

                {/* Real-Data Global vs Naver Split Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#C7D7E6] bg-[#F4F8FB] p-3">
                    <p className="text-[11px] font-bold text-[#244A70]">
                      해외 AI (ChatGPT·Gemini 등)
                    </p>
                    <p className="mt-1 font-data text-lg font-bold text-[#14161A]">
                      {shopSummary.globalMentioned} / {shopSummary.globalTotal}곳
                      노출
                    </p>
                    <p className="mt-0.5 text-xs text-[#4A505A]">
                      {shopSummary.globalBestRank !== null
                        ? `최고 #${shopSummary.globalBestRank}위`
                        : "아직 추천되지 않았어요"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#BEDCD7] bg-[#F2FAF9] p-3">
                    <p className="text-[11px] font-bold text-[#0F6E66]">
                      네이버 AI (브리핑·AI탭)
                    </p>
                    <p className="mt-1 font-data text-lg font-bold text-[#14161A]">
                      {shopSummary.domesticMentioned} /{" "}
                      {shopSummary.domesticTotal}곳 노출
                    </p>
                    <p className="mt-0.5 text-xs text-[#4A505A]">
                      {shopSummary.domesticBestRank !== null
                        ? `최고 #${shopSummary.domesticBestRank}위`
                        : "아직 추천되지 않았어요"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href="#ai-matrix"
                    className="font-semibold text-[#244A70] underline"
                  >
                    AI 6곳 비교표에서 위치 보기 ↓
                  </a>
                  <Link
                    href={reportHref}
                    prefetch={false}
                    className="font-semibold text-[#14161A] underline"
                  >
                    이 결과로 1장 리포트 인쇄 →
                  </Link>
                </div>
              </div>
            ) : shopSummary.status === "not_found" ? (
              <div
                role="status"
                className="space-y-2.5 rounded-lg border border-[#EED3AC] bg-[#FDF6EC] p-4"
              >
                <span className="inline-block rounded bg-[#B86E14] px-2 py-0.5 text-[11px] font-bold text-white">
                  상위 추천 미노출
                </span>
                <p className="text-base font-bold leading-snug text-[#14161A]">
                  {shopSummary.headlineKo}
                </p>
                <p className="text-xs leading-relaxed text-[#6E420A]">
                  {shopSummary.detailKo}
                </p>
                <div className="pt-1">
                  <a
                    href="#action-plan"
                    className="text-xs font-bold text-[#14161A] underline"
                  >
                    아래 맞춤 실행 전략 전체 보기 ↓
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-[#E4E0D8] bg-[#FAF8F4] p-4">
                <p className="text-base font-bold leading-snug text-[#14161A]">
                  {shopSummary.headlineKo}
                </p>
                <p className="text-xs leading-relaxed text-[#4A505A]">
                  {shopSummary.detailKo}
                </p>
                <p className="text-xs font-medium text-[#244A70]">
                  오른쪽 입력창에 우리 가게 이름을 적으면 해외 AI와 네이버 AI
                  노출 여부를 바로 확인해 드려요.
                </p>
              </div>
            )}
          </div>

          {/* Right: #1 First Priority Action Highlight */}
          <div className="flex min-w-0 flex-col justify-between bg-[#FAF8F4]/70 p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#14161A]">
                  지금 가장 먼저 할 일 (1순위)
                </h2>
                {firstAction && firstActionStyle ? (
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${firstActionStyle.badgeClass}`}
                  >
                    {firstAction.badgeKo}
                  </span>
                ) : null}
              </div>

              {firstAction ? (
                <div className="mt-3 space-y-2.5">
                  <p className="text-base font-bold leading-snug text-[#14161A]">
                    {firstAction.title}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4A505A]">
                    {firstAction.rationale}
                  </p>
                  {firstAction.actions[0] ? (
                    <div className="flex items-start gap-2 rounded-lg border border-[#E4E0D8] bg-white p-3 text-xs leading-relaxed text-[#14161A]">
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F6E66]"
                        aria-hidden="true"
                      >
                        <path
                          d="m3.5 8.5 3 3 6-6.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="font-medium">{firstAction.actions[0]}</span>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#6C727E]">
                  실행 과제 데이터를 준비하고 있어요.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E0D8] pt-3 text-xs">
              <a
                href="#action-plan"
                className="font-semibold text-[#14161A] underline"
              >
                전체 실행 전략 {diagnosis.prescriptions.length}건 보기 ↓
              </a>
              <Link
                href={reportHref}
                prefetch={false}
                className="font-semibold text-[#244A70] underline"
              >
                30일 체크리스트 인쇄
              </Link>
            </div>
          </div>
        </section>

        {/* 2. ACTIONABLE AI VISIBILITY STRATEGY PLAN (Moved Above Matrix) */}
        <section
          id="action-plan"
          className="scroll-mt-24 min-w-0 rounded-xl border border-[#D8D3C8] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.015em] text-[#14161A]">
                지금 바로 실행할 AI 노출 전략 ({diagnosis.prescriptions.length}건)
              </h2>
              <p className="mt-0.5 text-xs text-[#6C727E]">
                이 상권의 실제 AI 추천과 참고 출처 데이터를 분석해 우선순위가 높은
                순서대로 정리했어요.
              </p>
            </div>
            <Link
              href={reportHref}
              prefetch={false}
              className="text-xs font-semibold text-[#244A70] underline"
            >
              A4 1장 체크리스트로 인쇄하기
            </Link>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {diagnosis.prescriptions.map((item, idx) => {
              const pStyle = getPriorityStyle(item.priority);
              return (
                <article
                  key={item.id}
                  className={`flex min-w-0 flex-col justify-between rounded-xl border p-4 ${pStyle.cardClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-[#EFECE5] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[11px] font-bold ${pStyle.indexClass}`}
                        >
                          우선 과제 {idx + 1}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${pStyle.badgeClass}`}
                        >
                          {item.badgeKo}
                        </span>
                      </div>
                      <span className="font-data text-[11px] font-medium text-[#6C727E]">
                        {item.isFallback ? "추가 제안" : `규칙 ${item.ruleId}`}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[15px] font-bold leading-snug text-[#14161A]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A505A]">
                      {item.rationale}
                    </p>

                    <ul className="mt-3 space-y-2 border-t border-[#EFECE5] pt-3 text-xs leading-relaxed text-[#14161A]">
                      {item.actions.map((action) => (
                        <li key={action} className="flex items-start gap-2">
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F6E66]"
                            aria-hidden="true"
                          >
                            <path
                              d="m3.5 8.5 3 3 6-6.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {item.exampleQuestions.length > 0 ? (
                    <div className="mt-3.5 border-t border-[#EFECE5] pt-2.5">
                      <p className="text-[10px] font-semibold text-[#6C727E]">
                        손님이 실제로 묻는 질문
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.exampleQuestions.map((q) => (
                          <span
                            key={q}
                            className="rounded border border-[#E4E0D8] bg-white px-2 py-0.5 text-[11px] font-medium text-[#343A44]"
                          >
                            &ldquo;{q}&rdquo;
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. AI 6-MODEL COMPARISON MATRIX */}
        <section
          id="ai-matrix"
          className="scroll-mt-24 min-w-0 rounded-xl border border-[#E4E0D8] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.015em] text-[#14161A]">
                AI 6곳은 어디를 추천할까?
              </h2>
              <p className="mt-0.5 text-xs text-[#6C727E]">
                최근 4주 동안 해외 AI 4곳과 네이버 AI 2곳이 추천한 순서와
                횟수예요.{" "}
                <span className="font-medium text-[#4A505A] md:hidden">
                  표를 좌우로 밀어 6개 AI를 비교해 보세요.
                </span>
              </p>
            </div>

            <div className="w-full sm:w-72">
              <label htmlFor="brand-highlight-input" className="sr-only">
                우리 가게 이름으로 순위 찾기
              </label>
              <input
                id="brand-highlight-input"
                type="search"
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
                placeholder="우리 가게 이름으로 순위 찾기"
                className="w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 py-2 text-sm text-[#14161A] placeholder:text-[#6C727E] focus:border-[#14161A] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="scroll-x-clean mt-4 overflow-x-auto rounded-lg border border-[#E4E0D8]">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E0D8] text-xs">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-10 max-w-[138px] border-r border-[#E4E0D8] bg-[#F7F5F0] px-2.5 py-2.5 text-left font-bold text-[#14161A] shadow-[4px_0_8px_-4px_rgba(20,22,26,0.08)] sm:max-w-none sm:px-3.5 sm:shadow-none"
                  >
                    순위 · 업체명
                  </th>
                  <th
                    rowSpan={2}
                    className="hidden border-r border-[#E4E0D8] bg-[#F7F5F0] px-3 py-2.5 text-right font-bold text-[#14161A] sm:table-cell"
                  >
                    전체 추천 비율
                  </th>
                  {globalSnapshots.length > 0 ? (
                    <th
                      colSpan={globalSnapshots.length}
                      className="border-r-2 border-[#C8C3B8] bg-[#F0F5FA] px-3 py-2 text-center font-bold text-[#1E3F62]"
                    >
                      해외 AI ({globalSnapshots.length}곳)
                    </th>
                  ) : null}
                  {domesticSnapshots.length > 0 ? (
                    <th
                      colSpan={domesticSnapshots.length}
                      className="bg-[#EEF7F6] px-3 py-2 text-center font-bold text-[#0D5B54]"
                    >
                      네이버 AI ({domesticSnapshots.length}곳)
                    </th>
                  ) : null}
                </tr>
                <tr className="border-b border-[#E4E0D8] text-[11px] font-semibold">
                  {globalSnapshots.map((snap, idx) => (
                    <th
                      key={snap.model.modelId}
                      className={`bg-[#F7FAFC] px-2.5 py-2 text-center text-[#1E3F62] ${
                        idx === globalSnapshots.length - 1
                          ? "border-r-2 border-[#C8C3B8]"
                          : ""
                      }`}
                    >
                      <div className="whitespace-nowrap">
                        {shortModelName(snap.model.name)}
                      </div>
                      {snap.model.weight ? (
                        <div className="font-data font-normal text-[#4A6B8C]">
                          {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                  {domesticSnapshots.map((snap) => (
                    <th
                      key={snap.model.modelId}
                      className="bg-[#F5FBFA] px-2.5 py-2 text-center text-[#0D5B54]"
                    >
                      <div className="whitespace-nowrap">
                        {shortModelName(snap.model.name)}
                      </div>
                      {snap.model.weight ? (
                        <div className="font-data font-normal text-[#357D76]">
                          {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5] bg-white">
                {displayedRankings.map((entity) => {
                  const isHighlighted = matchedIds.has(entity.id);
                  return (
                    <tr
                      key={entity.id}
                      className={
                        isHighlighted
                          ? "bg-[#FDF6EC] font-semibold"
                          : "hover:bg-[#FAF8F4]"
                      }
                    >
                      <td
                        className={`sticky left-0 z-10 max-w-[138px] border-r border-[#EFECE5] px-2.5 py-2 text-[#14161A] shadow-[4px_0_8px_-4px_rgba(20,22,26,0.08)] sm:max-w-none sm:whitespace-nowrap sm:px-3.5 sm:py-2.5 sm:shadow-none ${
                          isHighlighted ? "bg-[#FDF6EC]" : "bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#F1EFE9] font-data text-[11px] font-bold text-[#4A505A]">
                            {entity.rank}
                          </span>
                          <span
                            className="truncate font-semibold"
                            title={entity.name}
                          >
                            {entity.name}
                          </span>
                        </div>
                        {typeof entity.inclusionRatePct === "number" ? (
                          <div className="mt-0.5 pl-6 font-data text-[10px] font-semibold text-[#6C727E] sm:hidden">
                            종합 {entity.inclusionRatePct.toFixed(1)}%
                          </div>
                        ) : null}
                      </td>
                      <td className="hidden whitespace-nowrap border-r border-[#EFECE5] px-3 py-2.5 text-right font-data font-bold text-[#14161A] sm:table-cell">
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
                            className={`whitespace-nowrap px-2.5 py-2.5 text-center font-data ${
                              isGroupBoundary
                                ? "border-r-2 border-[#C8C3B8]"
                                : ""
                            }`}
                          >
                            {cell ? (
                              <div className="inline-flex flex-col items-center">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                                    cell.rank === 1
                                      ? "bg-[#14161A] text-white"
                                      : cell.rank <= 3
                                        ? "bg-[#E4E0D8] text-[#14161A]"
                                        : "bg-[#F1EFE9] text-[#4A505A]"
                                  }`}
                                >
                                  #{cell.rank}
                                </span>
                                {typeof cell.mentions === "number" &&
                                typeof cell.trials === "number" ? (
                                  <span className="mt-0.5 text-[10px] font-medium text-[#5A606B]">
                                    {cell.mentions}/{cell.trials}회
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-xs text-[#9CA3AF]">—</span>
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

        {/* 4. DEEP EVIDENCE: 3 Core District KPIs */}
        <section className="space-y-3">
          <h2 className="text-base font-bold tracking-[-0.015em] text-[#14161A]">
            상권 핵심 지표 3가지
          </h2>
          <div className="grid divide-y divide-[#E4E0D8] overflow-hidden rounded-xl border border-[#D8D3C8] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
            {/* KPI 1: Divergence */}
            <div className="min-w-0 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4A505A]">
                  AI 추천 차이
                </h3>
                <span
                  className={`rounded border px-2 py-0.5 text-[11px] font-bold ${divStyle.badgeClass}`}
                >
                  {diagnosis.divergence.labelKo}
                </span>
              </div>
              <p className="mt-2 font-data text-4xl font-bold tracking-tight text-[#14161A]">
                {diagnosis.divergence.score}
                <span className="ml-1 text-sm font-normal text-[#6C727E]">
                  /100
                </span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6C727E]">
                {diagnosis.divergence.badgeText ??
                  "해외 AI와 네이버 AI가 추천하는 곳이 얼마나 다른지 보여줘요. 점수가 높을수록 한쪽 AI만 챙기면 손해예요."}
              </p>
              <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-[#EFECE5] pt-3 text-xs">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#244A70]">
                    ChatGPT·Gemini 등 1위
                  </p>
                  <p className="mt-0.5 truncate font-semibold text-[#14161A]">
                    {diagnosis.divergence.globalTop5[0]?.name ?? "-"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#0F6E66]">
                    네이버 AI 1위
                  </p>
                  <p className="mt-0.5 truncate font-semibold text-[#14161A]">
                    {diagnosis.divergence.domesticTop5[0]?.name ?? "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* KPI 2: Opportunity */}
            <div className="min-w-0 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4A505A]">
                  공략 기회 점수
                </h3>
                <span
                  className={`rounded border px-2 py-0.5 font-data text-[11px] font-bold ${oppStyle.badgeClass}`}
                >
                  {diagnosis.opportunity.grade}등급
                </span>
              </div>
              <p className="mt-2 font-data text-4xl font-bold tracking-tight text-[#14161A]">
                {diagnosis.opportunity.score}
                <span className="ml-1 text-sm font-normal text-[#6C727E]">
                  /100
                </span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6C727E]">
                지금 도전했을 때 추천 순위에 오르기 얼마나 쉬운지 보여줘요.
                등급이 높을수록 빈틈이 커요.
              </p>
              <div className="mt-3.5 space-y-2 border-t border-[#EFECE5] pt-3 text-xs">
                {[
                  {
                    label: "1~2위 격차(역전 여지) 40%",
                    value: diagnosis.opportunity.components.ciOverlapScore,
                  },
                  {
                    label: "AI별 1위 엇갈림 35%",
                    value: diagnosis.opportunity.components.volatilityScore,
                  },
                  {
                    label: "상위 쏠림이 적은 정도 25%",
                    value: diagnosis.opportunity.components.fragmentationScore,
                  },
                ].map((sub) => (
                  <div key={sub.label} className="space-y-0.5">
                    <div className="flex justify-between text-[11px] text-[#4A505A]">
                      <span>{sub.label}</span>
                      <span className="font-data font-bold text-[#14161A]">
                        {sub.value}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                      <div
                        className={`h-full rounded-full ${oppStyle.barClass}`}
                        style={{ width: `${sub.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* KPI 3: Top Citation Channels */}
            <div className="min-w-0 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4A505A]">
                  AI가 가장 많이 참고한 곳 TOP 3
                </h3>
                <span className="font-data text-xs font-medium text-[#6C727E]">
                  총 {diagnosis.citations.totalCount}건
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6C727E]">
                AI가 이 동네를 추천할 때 주로 찾아본 채널이에요.
              </p>
              {diagnosis.citations.topChannels.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {diagnosis.citations.topChannels.slice(0, 3).map((ch) => (
                    <div key={ch.channel} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#14161A]">
                          {ch.labelKo}
                        </span>
                        <span className="font-data font-bold text-[#14161A]">
                          {ch.sharePct.toFixed(1)}% ({ch.count})
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                        <div
                          className="h-full rounded-full bg-[#244A70]"
                          style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#6C727E]">
                  이번 조사에서는 AI가 참고한 출처 링크가 집계되지 않았어요.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Balanced Citation Evidence Sheet */}
        <section className="overflow-hidden rounded-xl border border-[#E4E0D8] bg-white">
          <div className="border-b border-[#E4E0D8] p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-base font-bold text-[#14161A]">
                AI가 추천할 때 참고한 곳
              </h2>
              <p className="text-xs text-[#6C727E]">
                6개 AI 답변에서 참고한 사이트를 채널별로 정리했어요{" "}
                <span className="whitespace-nowrap">
                  (총{" "}
                  <span className="font-data font-semibold text-[#14161A]">
                    {diagnosis.citations.totalCount}건
                  </span>
                  )
                </span>
              </p>
            </div>

            {diagnosis.citations.topChannels.length > 0 ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {diagnosis.citations.topChannels.map((ch) => (
                  <div key={ch.channel} className="min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#14161A]">
                        {ch.labelKo}
                      </span>
                      <span className="font-data font-bold text-[#244A70]">
                        {ch.sharePct.toFixed(1)}% ({ch.count})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                      <div
                        className="h-full rounded-full bg-[#244A70]"
                        style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                      />
                    </div>
                    {ch.topDomains.length > 0 ? (
                      <p className="truncate text-[11px] text-[#6C727E]">
                        {ch.topDomains
                          .slice(0, 2)
                          .map((d) => `${d.domain}(${d.count})`)
                          .join(", ")}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#6C727E]">
                이번 조사에서는 참고 사이트 정보가 집계되지 않았어요.
              </p>
            )}
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h3 className="text-sm font-bold text-[#14161A]">
                AI가 실제로 참고한 웹페이지 (상위{" "}
                {diagnosis.topCitedUrls?.length ?? 0}건)
              </h3>
              <p className="text-xs text-[#6C727E]">
                위 비율은 사이트(도메인) 기준이고, 아래 목록은 실제 참고된 개별
                페이지예요.
              </p>
            </div>

            {diagnosis.topCitedUrls && diagnosis.topCitedUrls.length > 0 ? (
              <ul className="mt-3 grid divide-y divide-[#EFECE5] md:grid-cols-2 md:gap-x-8">
                {diagnosis.topCitedUrls.map((cited) => (
                  <li
                    key={cited.url}
                    className="flex min-w-0 items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        href={cited.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-xs font-semibold text-[#244A70] hover:underline"
                      >
                        {cited.title}
                      </a>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#6C727E]">
                        <span className="font-semibold text-[#4A505A]">
                          {CITATION_CHANNEL_LABELS[cited.channel]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{cited.domain}</span>
                      </div>
                    </div>
                    <span className="shrink-0 font-data text-[11px] font-semibold text-[#4A505A]">
                      AI {cited.count}곳
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#6C727E]">
                참고한 웹페이지 주소가 제공되지 않았어요.
              </p>
            )}
          </div>
        </section>

        {/* Bottom: Other Industries in Region + Formula Transparency */}
        <section className="grid divide-y divide-[#E4E0D8] overflow-hidden rounded-xl border border-[#E4E0D8] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="min-w-0 p-5">
            <h3 className="text-sm font-bold text-[#14161A]">
              {diagnosis.regionName ?? "이 지역"}의 다른 업종도 보기
            </h3>
            {otherIndustriesInRegion.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {otherIndustriesInRegion.map((other) => (
                  <Link
                    key={other.diagnosisKey}
                    href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                    prefetch={false}
                    className="rounded-md border border-[#E4E0D8] bg-[#F7F5F0] px-3 py-1.5 text-xs font-semibold text-[#343A44] transition-colors hover:border-[#14161A] hover:bg-white hover:text-[#14161A]"
                  >
                    {other.nameKo}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#6C727E]">
                이 지역의 다른 업종 데이터가 아직 없어요.
              </p>
            )}
          </div>

          <div className="min-w-0 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#14161A]">
                이 점수는 어떻게 계산했나요?
              </h3>
              <Link
                href="/methodology"
                className="text-xs font-semibold text-[#244A70] underline"
              >
                자세한 계산 공식 보기
              </Link>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#4A505A]">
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
