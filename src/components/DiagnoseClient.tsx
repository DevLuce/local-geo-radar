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
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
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

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        {/* Clean Modern Masthead */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E5968] transition-colors hover:text-[#2563EB]"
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
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#191F28] sm:text-3xl">
              {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
              {diagnosis.categoryName} AI 상권 진단
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7684]">
              {diagnosis.questionText ? (
                <span>
                  실제 조사 질문{" "}
                  <strong className="font-semibold text-[#191F28]">
                    &ldquo;{diagnosis.questionText}&rdquo;
                  </strong>
                </span>
              ) : null}
              {diagnosis.windowFromWeek && diagnosis.windowToWeek ? (
                <span className="font-data">
                  ({diagnosis.windowFromWeek} ~ {diagnosis.windowToWeek})
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={reportHref}
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              <span>1페이지 인쇄 리포트</span>
            </Link>
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded-xl border border-[#E5E8EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#4E5968] transition-colors hover:bg-[#F2F4F7] hover:text-[#191F28]"
            >
              {copied ? "링크를 복사했어요" : "링크 복사"}
            </button>
          </div>
        </section>

        {notice ? (
          <div
            role="status"
            className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3.5 text-sm text-[#B45309]"
          >
            {notice}
          </div>
        ) : null}

        {/* 1. ACTION-FIRST TOP CONCLUSION: Shop Diagnosis Result + #1 First Action */}
        <section className="grid divide-y divide-[#EAEDF1] overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_-12px_rgba(15,23,42,0.09)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)] lg:divide-x lg:divide-y-0">
          {/* Left: Shop Exposure Verdict & Live Input */}
          <div className="min-w-0 space-y-5 p-6 sm:p-7">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold tracking-[-0.015em] text-[#191F28]">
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
                  className="w-full rounded-xl border border-transparent bg-[#F2F4F7] px-3.5 py-2.5 text-xs text-[#191F28] placeholder:text-[#8B95A1] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {shopSummary.status === "found" && shopSummary.matchedEntity ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#D1FAE5] bg-[#ECFDF5] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#059669] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      추천 목록 확인 · 전체 #{shopSummary.matchedEntity.rank}위
                    </span>
                    {typeof shopSummary.matchedEntity.inclusionRatePct ===
                    "number" ? (
                      <span className="font-data text-xs font-semibold text-[#047857]">
                        전체 추천 비율{" "}
                        {shopSummary.matchedEntity.inclusionRatePct.toFixed(1)}%
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2.5 text-[17px] font-bold leading-snug text-[#191F28]">
                    {shopSummary.headlineKo}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#2A5E4E]">
                    {shopSummary.detailKo}
                  </p>
                </div>

                {/* Real-Data Global vs Naver Split Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5 sm:p-4">
                    <p className="whitespace-nowrap text-[11px] font-bold text-[#1D4ED8]">
                      해외 AI (ChatGPT 등)
                    </p>
                    <p className="mt-1.5 font-data text-lg font-bold text-[#191F28]">
                      {shopSummary.globalMentioned} / {shopSummary.globalTotal}곳
                      노출
                    </p>
                    <p className="mt-0.5 text-xs text-[#3B6CB7]">
                      {shopSummary.globalBestRank !== null
                        ? `최고 #${shopSummary.globalBestRank}위`
                        : "아직 추천되지 않았어요"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-3.5 sm:p-4">
                    <p className="whitespace-nowrap text-[11px] font-bold text-[#047857]">
                      네이버 AI (브리핑·AI탭)
                    </p>
                    <p className="mt-1.5 font-data text-lg font-bold text-[#191F28]">
                      {shopSummary.domesticMentioned} /{" "}
                      {shopSummary.domesticTotal}곳 노출
                    </p>
                    <p className="mt-0.5 text-xs text-[#2A7B62]">
                      {shopSummary.domesticBestRank !== null
                        ? `최고 #${shopSummary.domesticBestRank}위`
                        : "아직 추천되지 않았어요"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <a
                    href="#ai-matrix"
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    AI 6곳 비교표에서 위치 보기 ↓
                  </a>
                  <Link
                    href={reportHref}
                    prefetch={false}
                    className="font-semibold text-[#4E5968] hover:text-[#191F28] hover:underline"
                  >
                    이 결과로 1장 리포트 인쇄 →
                  </Link>
                </div>
              </div>
            ) : shopSummary.status === "not_found" ? (
              <div
                role="status"
                className="space-y-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-5"
              >
                <span className="inline-block rounded-md bg-[#D97706] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  상위 추천 미노출
                </span>
                <p className="text-[17px] font-bold leading-snug text-[#191F28]">
                  {shopSummary.headlineKo}
                </p>
                <p className="text-xs leading-relaxed text-[#92400E]">
                  {shopSummary.detailKo}
                </p>
                <div className="pt-1">
                  <a
                    href="#action-plan"
                    className="text-xs font-bold text-[#B45309] underline"
                  >
                    아래 맞춤 실행 전략 전체 보기 ↓
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl bg-[#F8FAFC] p-5">
                <p className="text-[17px] font-bold leading-snug text-[#191F28]">
                  {shopSummary.headlineKo}
                </p>
                <p className="text-xs leading-relaxed text-[#4E5968]">
                  {shopSummary.detailKo}
                </p>
                <p className="text-xs font-medium text-[#2563EB]">
                  오른쪽 입력창에 우리 가게 이름을 적으면 해외 AI와 네이버 AI
                  노출 여부를 바로 확인해 드려요.
                </p>
              </div>
            )}
          </div>

          {/* Right: #1 First Priority Action Highlight */}
          <div className="flex min-w-0 flex-col justify-between bg-[#F8FAFC] p-6 sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#191F28]">
                  지금 가장 먼저 할 일 (1순위)
                </h2>
                {firstAction && firstActionStyle ? (
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold ${firstActionStyle.badgeClass}`}
                  >
                    {firstAction.badgeKo}
                  </span>
                ) : null}
              </div>

              {firstAction ? (
                <div className="mt-3.5 space-y-3">
                  <p className="text-[17px] font-bold leading-snug text-[#191F28]">
                    {firstAction.title}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4E5968]">
                    {firstAction.rationale}
                  </p>
                  {firstAction.actions[0] ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#EAEDF1] bg-white p-3.5 text-xs leading-relaxed text-[#191F28]">
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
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
                <p className="mt-3 text-xs text-[#6B7684]">
                  실행 과제 데이터를 준비하고 있어요.
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEDF1] pt-3.5 text-xs">
              <a
                href="#action-plan"
                className="font-semibold text-[#191F28] hover:text-[#2563EB] hover:underline"
              >
                전체 실행 전략 {diagnosis.prescriptions.length}건 보기 ↓
              </a>
              <Link
                href={reportHref}
                prefetch={false}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                30일 체크리스트 인쇄
              </Link>
            </div>
          </div>
        </section>

        {/* 2. ACTIONABLE AI VISIBILITY STRATEGY PLAN */}
        <section id="action-plan" className="scroll-mt-24 space-y-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#191F28]">
                지금 바로 실행할 AI 노출 전략 ({diagnosis.prescriptions.length}건)
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7684]">
                이 상권의 실제 AI 추천과 참고 출처 데이터를 분석해 우선순위가 높은
                순서대로 정리했어요.
              </p>
            </div>
            <Link
              href={reportHref}
              prefetch={false}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              A4 1장 체크리스트로 인쇄하기
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {diagnosis.prescriptions.map((item, idx) => {
              const pStyle = getPriorityStyle(item.priority);
              return (
                <article
                  key={item.id}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#E5E8EB] bg-white p-5 sm:p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#6B7684]">
                          우선 과제 {idx + 1}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${pStyle.badgeClass}`}
                        >
                          {item.badgeKo}
                        </span>
                      </div>
                      <span className="font-data text-[11px] font-medium text-[#8B95A1]">
                        {item.isFallback ? "추가 제안" : `규칙 ${item.ruleId}`}
                      </span>
                    </div>

                    <h3 className="text-[16px] font-bold leading-snug text-[#191F28]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#4E5968]">
                      {item.rationale}
                    </p>

                    <ul className="mt-4 space-y-2.5 border-t border-[#F2F4F7] pt-4 text-xs leading-relaxed text-[#191F28]">
                      {item.actions.map((action) => (
                        <li key={action} className="flex items-start gap-2">
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]"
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
                    <div className="mt-4 border-t border-[#F2F4F7] pt-3">
                      <p className="text-[11px] font-semibold text-[#6B7684]">
                        손님이 실제로 묻는 질문
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.exampleQuestions.map((q) => (
                          <span
                            key={q}
                            className="rounded-lg bg-[#F2F4F7] px-2.5 py-1 text-[11px] font-medium text-[#4E5968]"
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
          className="scroll-mt-24 min-w-0 rounded-2xl border border-[#E5E8EB] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#191F28]">
                AI 6곳은 어디를 추천할까?
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7684]">
                최근 4주 동안 해외 AI 4곳과 네이버 AI 2곳이 추천한 순서와
                횟수예요.{" "}
                <span className="font-medium text-[#4E5968] md:hidden">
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
                className="w-full rounded-xl border border-transparent bg-[#F2F4F7] px-3.5 py-2.5 text-sm text-[#191F28] placeholder:text-[#8B95A1] transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="scroll-x-clean mt-5 overflow-x-auto rounded-xl border border-[#EAEDF1]">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#EAEDF1] text-xs">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-10 max-w-[138px] border-r border-[#EAEDF1] bg-[#F8FAFC] px-3 py-3 text-left font-bold text-[#191F28] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.06)] sm:max-w-none sm:px-4 sm:shadow-none"
                  >
                    순위 · 업체명
                  </th>
                  <th
                    rowSpan={2}
                    className="hidden border-r border-[#EAEDF1] bg-[#F8FAFC] px-3.5 py-3 text-right font-bold text-[#191F28] sm:table-cell"
                  >
                    전체 추천 비율
                  </th>
                  {globalSnapshots.length > 0 ? (
                    <th
                      colSpan={globalSnapshots.length}
                      className="border-r-2 border-[#DBEAFE] bg-[#EFF6FF] px-3 py-2.5 text-left font-bold text-[#1D4ED8] sm:text-center"
                    >
                      해외 AI ({globalSnapshots.length}곳)
                    </th>
                  ) : null}
                  {domesticSnapshots.length > 0 ? (
                    <th
                      colSpan={domesticSnapshots.length}
                      className="bg-[#ECFDF5] px-3 py-2.5 text-left font-bold text-[#047857] sm:text-center"
                    >
                      네이버 AI ({domesticSnapshots.length}곳)
                    </th>
                  ) : null}
                </tr>
                <tr className="border-b border-[#EAEDF1] text-[11px] font-semibold">
                  {globalSnapshots.map((snap, idx) => (
                    <th
                      key={snap.model.modelId}
                      className={`bg-[#F7FAFF] px-3 py-2 text-center text-[#1D4ED8] ${
                        idx === globalSnapshots.length - 1
                          ? "border-r-2 border-[#DBEAFE]"
                          : ""
                      }`}
                    >
                      <div className="whitespace-nowrap">
                        {shortModelName(snap.model.name)}
                      </div>
                      {snap.model.weight ? (
                        <div className="font-data font-normal text-[#3B6CB7]">
                          {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                  {domesticSnapshots.map((snap) => (
                    <th
                      key={snap.model.modelId}
                      className="bg-[#F4FCF8] px-3 py-2 text-center text-[#047857]"
                    >
                      <div className="whitespace-nowrap">
                        {shortModelName(snap.model.name)}
                      </div>
                      {snap.model.weight ? (
                        <div className="font-data font-normal text-[#2A7B62]">
                          {Math.round(snap.model.weight * 100)}%
                        </div>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7] bg-white">
                {displayedRankings.map((entity) => {
                  const isHighlighted = matchedIds.has(entity.id);
                  return (
                    <tr
                      key={entity.id}
                      className={
                        isHighlighted
                          ? "bg-[#EFF6FF]/75 font-semibold"
                          : "hover:bg-[#F8FAFC]"
                      }
                    >
                      <td
                        className={`sticky left-0 z-10 max-w-[138px] border-r border-[#F2F4F7] px-3 py-3 text-[#191F28] shadow-[4px_0_8px_-4px_rgba(15,23,42,0.06)] sm:max-w-none sm:whitespace-nowrap sm:px-4 sm:py-3.5 sm:shadow-none ${
                          isHighlighted ? "bg-[#EFF6FF]" : "bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F2F4F7] font-data text-[11px] font-bold text-[#4E5968]">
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
                          <div className="mt-0.5 pl-7 font-data text-[10px] font-semibold text-[#6B7684] sm:hidden">
                            종합 {entity.inclusionRatePct.toFixed(1)}%
                          </div>
                        ) : null}
                      </td>
                      <td className="hidden whitespace-nowrap border-r border-[#F2F4F7] px-3.5 py-3.5 text-right font-data font-bold text-[#191F28] sm:table-cell">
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
                            className={`whitespace-nowrap px-3 py-3.5 text-center font-data ${
                              isGroupBoundary
                                ? "border-r-2 border-[#DBEAFE]"
                                : ""
                            }`}
                          >
                            {cell ? (
                              <div className="inline-flex flex-col items-center">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                                    cell.rank === 1
                                      ? "bg-[#191F28] text-white"
                                      : cell.rank <= 3
                                        ? "bg-[#EFF6FF] text-[#1D4ED8]"
                                        : "bg-[#F2F4F7] text-[#4E5968]"
                                  }`}
                                >
                                  #{cell.rank}
                                </span>
                                {typeof cell.mentions === "number" &&
                                typeof cell.trials === "number" ? (
                                  <span className="mt-0.5 text-[10px] font-medium text-[#6B7684]">
                                    {cell.mentions}/{cell.trials}회
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="text-xs text-[#CBD5E1]">—</span>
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
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#191F28]">
            상권 핵심 지표 3가지
          </h2>
          <div className="grid divide-y divide-[#EAEDF1] overflow-hidden rounded-2xl border border-[#E5E8EB] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
            {/* KPI 1: Divergence */}
            <div className="min-w-0 p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4E5968]">
                  AI 추천 차이
                </h3>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${divStyle.badgeClass}`}
                >
                  {diagnosis.divergence.labelKo}
                </span>
              </div>
              <p className="mt-2.5 font-data text-4xl font-bold tracking-tight text-[#191F28]">
                {diagnosis.divergence.score}
                <span className="ml-1 text-sm font-normal text-[#8B95A1]">
                  /100
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#6B7684]">
                {diagnosis.divergence.badgeText ??
                  "해외 AI와 네이버 AI가 추천하는 곳이 얼마나 다른지 보여줘요. 점수가 높을수록 한쪽 AI만 챙기면 손해예요."}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F2F4F7] pt-3.5 text-xs">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#1D4ED8]">
                    ChatGPT·Gemini 등 1위
                  </p>
                  <p className="mt-0.5 truncate font-semibold text-[#191F28]">
                    {diagnosis.divergence.globalTop5[0]?.name ?? "-"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#047857]">
                    네이버 AI 1위
                  </p>
                  <p className="mt-0.5 truncate font-semibold text-[#191F28]">
                    {diagnosis.divergence.domesticTop5[0]?.name ?? "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* KPI 2: Opportunity */}
            <div className="min-w-0 p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4E5968]">
                  공략 기회 점수
                </h3>
                <span
                  className={`rounded-md border px-2 py-0.5 font-data text-[11px] font-bold ${oppStyle.badgeClass}`}
                >
                  {diagnosis.opportunity.grade}등급
                </span>
              </div>
              <p className="mt-2.5 font-data text-4xl font-bold tracking-tight text-[#191F28]">
                {diagnosis.opportunity.score}
                <span className="ml-1 text-sm font-normal text-[#8B95A1]">
                  /100
                </span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#6B7684]">
                지금 도전했을 때 추천 순위에 오르기 얼마나 쉬운지 보여줘요.
                등급이 높을수록 빈틈이 커요.
              </p>
              <div className="mt-4 space-y-2.5 border-t border-[#F2F4F7] pt-3.5 text-xs">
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
                  <div key={sub.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#4E5968]">
                      <span>{sub.label}</span>
                      <span className="font-data font-bold text-[#191F28]">
                        {sub.value}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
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
            <div className="min-w-0 p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#4E5968]">
                  AI가 가장 많이 참고한 곳 TOP 3
                </h3>
                <span className="font-data text-xs font-medium text-[#6B7684]">
                  총 {diagnosis.citations.totalCount}건
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#6B7684]">
                AI가 이 동네를 추천할 때 주로 찾아본 채널이에요.
              </p>
              {diagnosis.citations.topChannels.length > 0 ? (
                <div className="mt-4 space-y-3.5">
                  {diagnosis.citations.topChannels.slice(0, 3).map((ch) => (
                    <div key={ch.channel} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#191F28]">
                          {ch.labelKo}
                        </span>
                        <span className="font-data font-bold text-[#191F28]">
                          {ch.sharePct.toFixed(1)}% ({ch.count})
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#6B7684]">
                  이번 조사에서는 AI가 참고한 출처 링크가 집계되지 않았어요.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Balanced Citation Evidence Sheet */}
        <section className="overflow-hidden rounded-2xl border border-[#E5E8EB] bg-white">
          <div className="border-b border-[#EAEDF1] p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-base font-bold text-[#191F28]">
                AI가 추천할 때 참고한 곳
              </h2>
              <p className="text-xs text-[#6B7684]">
                6개 AI 답변에서 참고한 사이트를 채널별로 정리했어요{" "}
                <span className="whitespace-nowrap">
                  (총{" "}
                  <span className="font-data font-semibold text-[#191F28]">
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
                      <span className="font-semibold text-[#191F28]">
                        {ch.labelKo}
                      </span>
                      <span className="font-data font-bold text-[#2563EB]">
                        {ch.sharePct.toFixed(1)}% ({ch.count})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                      <div
                        className="h-full rounded-full bg-[#2563EB]"
                        style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                      />
                    </div>
                    {ch.topDomains.length > 0 ? (
                      <p className="truncate text-[11px] text-[#6B7684]">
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
              <p className="mt-3 text-xs text-[#6B7684]">
                이번 조사에서는 참고 사이트 정보가 집계되지 않았어요.
              </p>
            )}
          </div>

          <div className="p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h3 className="text-sm font-bold text-[#191F28]">
                AI가 실제로 참고한 웹페이지 (상위{" "}
                {diagnosis.topCitedUrls?.length ?? 0}건)
              </h3>
              <p className="text-xs text-[#6B7684]">
                위 비율은 사이트(도메인) 기준이고, 아래 목록은 실제 참고된 개별
                페이지예요.
              </p>
            </div>

            {diagnosis.topCitedUrls && diagnosis.topCitedUrls.length > 0 ? (
              <ul className="mt-3 grid divide-y divide-[#F2F4F7] md:grid-cols-2 md:gap-x-8">
                {diagnosis.topCitedUrls.map((cited) => (
                  <li
                    key={cited.url}
                    className="flex min-w-0 items-start justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        href={cited.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        {cited.title}
                      </a>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#6B7684]">
                        <span className="font-semibold text-[#4E5968]">
                          {CITATION_CHANNEL_LABELS[cited.channel]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{cited.domain}</span>
                      </div>
                    </div>
                    <span className="shrink-0 font-data text-[11px] font-semibold text-[#4E5968]">
                      AI {cited.count}곳
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#6B7684]">
                참고한 웹페이지 주소가 제공되지 않았어요.
              </p>
            )}
          </div>
        </section>

        {/* Bottom: Other Industries in Region + Formula Transparency */}
        <section className="grid divide-y divide-[#EAEDF1] overflow-hidden rounded-2xl border border-[#E5E8EB] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="min-w-0 p-6">
            <h3 className="text-sm font-bold text-[#191F28]">
              {diagnosis.regionName ?? "이 지역"}의 다른 업종도 보기
            </h3>
            {otherIndustriesInRegion.length > 0 ? (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {otherIndustriesInRegion.map((other) => (
                  <Link
                    key={other.diagnosisKey}
                    href={`/diagnose/${encodeURIComponent(other.diagnosisKey)}`}
                    prefetch={false}
                    className="rounded-lg border border-[#E5E8EB] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#4E5968] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                  >
                    {other.nameKo}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#6B7684]">
                이 지역의 다른 업종 데이터가 아직 없어요.
              </p>
            )}
          </div>

          <div className="min-w-0 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#191F28]">
                이 점수는 어떻게 계산했나요?
              </h3>
              <Link
                href="/methodology"
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                자세한 계산 공식 보기
              </Link>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#4E5968]">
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
