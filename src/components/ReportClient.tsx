"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  getDivergenceStyle,
  getOpportunityStyle,
  getPriorityStyle,
} from "@/components/score-styles";
import type { DiagnoseApiResponse } from "@/lib/genrank/types";

interface ReportClientProps {
  data: DiagnoseApiResponse;
  initialAgency?: string;
  initialTarget?: string;
}

export function ReportClient({
  data,
  initialAgency = "",
  initialTarget = "",
}: ReportClientProps) {
  const { diagnosis } = data;
  const [agency, setAgency] = useState(initialAgency);
  const [targetBrand, setTargetBrand] = useState(initialTarget);
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  const diagnosisKey =
    diagnosis.diagnosisKey ??
    `${diagnosis.categoryKey}--${diagnosis.regionSlug ?? ""}`;

  // Sync agency & target query params in address bar without network reload
  useEffect(() => {
    const url = new URL(window.location.href);
    const trimmedAgency = agency.trim();
    const trimmedTarget = targetBrand.trim();

    if (trimmedAgency) {
      url.searchParams.set("agency", trimmedAgency);
    } else {
      url.searchParams.delete("agency");
    }

    if (trimmedTarget) {
      url.searchParams.set("target", trimmedTarget);
    } else {
      url.searchParams.delete("target");
    }

    window.history.replaceState(null, "", url.toString());
    setShareUrl(url.toString());
  }, [agency, targetBrand]);

  const normalizedTarget = targetBrand.trim().toLowerCase();

  const targetMatch = useMemo(() => {
    if (normalizedTarget.length < 2) return null;
    return (
      diagnosis.rankings.find((r) =>
        r.name.toLowerCase().includes(normalizedTarget),
      ) ?? null
    );
  }, [diagnosis.rankings, normalizedTarget]);

  const divStyle = getDivergenceStyle(diagnosis.divergence.level);
  const oppStyle = getOpportunityStyle(diagnosis.opportunity.grade);
  const topChannel = diagnosis.citations.topChannels[0] ?? null;
  const top3Prescriptions = diagnosis.prescriptions.slice(0, 3);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:min-h-0 print:bg-white print:pb-0">
      {/* Top Print-Hidden Control Bar */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/diagnose/${encodeURIComponent(diagnosisKey)}`}
              prefetch={false}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← 상세 진단
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              지도 허브
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="report-agency-input">
              발행처 또는 대행사명 입력
            </label>
            <input
              id="report-agency-input"
              type="text"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              placeholder="발행처/대행사명 (선택)"
              className="w-44 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />

            <label className="sr-only" htmlFor="report-target-input">
              타깃 상호명 입력
            </label>
            <input
              id="report-target-input"
              type="text"
              value={targetBrand}
              onChange={(e) => setTargetBrand(e.target.value)}
              placeholder="타깃 상호명 (선택)"
              className="w-40 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              PDF 저장 / 인쇄
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? "공유 링크 복사됨 ✓" : "공유 링크 복사"}
            </button>
          </div>
        </div>
      </div>

      {/* A4 Portrait 1-Page Sheet */}
      <article className="print-sheet mx-auto mt-6 max-w-[210mm] rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8 print:mt-0 print:rounded-none">
        {/* 1. Report Header */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              동네AI처방 · 1페이지 로컬 AI 상권 진단 리포트
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
              {diagnosis.categoryName}
            </h1>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              기준 주간 {diagnosis.weekStart}
              {diagnosis.methodologyVersion
                ? ` · GenRank v${diagnosis.methodologyVersion}`
                : ""}
              {diagnosis.questionText
                ? ` · 실측 질문 "${diagnosis.questionText}"`
                : ""}
            </p>
          </div>

          <div className="shrink-0 text-right">
            {agency.trim() ? (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3 py-1 text-xs">
                <span className="text-slate-500">Prepared by</span>
                <span className="font-bold text-slate-900">{agency.trim()}</span>
              </div>
            ) : (
              <span className="inline-block rounded-md bg-slate-900 px-3 py-1 text-[11px] font-bold text-white">
                Local GEO Radar
              </span>
            )}

            {normalizedTarget.length >= 2 ? (
              <p className="mt-1.5 text-[11px] font-semibold">
                {targetMatch ? (
                  <span className="text-emerald-700">
                    타깃 &ldquo;{targetMatch.name}&rdquo; 종합 #{targetMatch.rank}위
                    확인
                  </span>
                ) : (
                  <span className="text-red-700">
                    타깃 &ldquo;{targetBrand.trim()}&rdquo; 상위권 미노출
                  </span>
                )}
              </p>
            ) : null}
          </div>
        </header>

        {/* 2. 3 Core KPI Summary Boxes */}
        <section className="print-avoid-break mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-600">AI 맹점 지수</span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${divStyle.badgeClass}`}
              >
                {diagnosis.divergence.labelKo}
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
              {diagnosis.divergence.score}
              <span className="ml-0.5 text-xs font-normal text-slate-500">
                / 100
              </span>
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              해외 AI(4) vs 네이버 AI(2) 추천 괴리
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-600">공략 기회 지수</span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${oppStyle.badgeClass}`}
              >
                {diagnosis.opportunity.grade}등급
              </span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
              {diagnosis.opportunity.score}
              <span className="ml-0.5 text-xs font-normal text-slate-500">
                / 100
              </span>
            </p>
            <p className="mt-1 text-[10px] text-slate-500 tabular-nums">
              경합 {diagnosis.opportunity.components.ciOverlapScore} · 분산{" "}
              {diagnosis.opportunity.components.volatilityScore} · 비독점{" "}
              {diagnosis.opportunity.components.fragmentationScore}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-600">최다 인용 채널</span>
              <span className="text-[10px] font-medium text-slate-500 tabular-nums">
                총 {diagnosis.citations.totalCount}건
              </span>
            </div>
            <p className="mt-1.5 truncate text-lg font-bold text-slate-900">
              {topChannel?.labelKo ?? "집계 없음"}
            </p>
            <p className="mt-1 text-[10px] font-semibold text-slate-600 tabular-nums">
              {topChannel
                ? `전체 인용의 ${topChannel.sharePct.toFixed(1)}% (${topChannel.count}건)`
                : "인용 데이터 없음"}
            </p>
          </div>
        </section>

        {/* 3. Side-by-Side Global TOP 5 vs Naver TOP 5 */}
        <section className="print-avoid-break mt-4">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-800">
            1. 해외 AI TOP 5 vs 국내(네이버) AI TOP 5 추천 비교
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="overflow-hidden rounded-lg border border-blue-200">
              <div className="border-b border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-900">
                해외 AI 그룹 (ChatGPT · Claude · Gemini · Google)
              </div>
              <ol className="divide-y divide-slate-100 bg-white text-xs">
                {diagnosis.divergence.globalTop5.length > 0 ? (
                  diagnosis.divergence.globalTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`g-${item.id}`}
                        className={`flex items-center justify-between px-3 py-1.5 ${
                          isTarget ? "bg-amber-50 font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-slate-900">
                          <span className="mr-2 font-bold text-blue-800 tabular-nums">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-slate-500">데이터 없음</li>
                )}
              </ol>
            </div>

            <div className="overflow-hidden rounded-lg border border-emerald-200">
              <div className="border-b border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-900">
                국내 네이버 AI 그룹 (네이버 AI 브리핑 · AI탭)
              </div>
              <ol className="divide-y divide-slate-100 bg-white text-xs">
                {diagnosis.divergence.domesticTop5.length > 0 ? (
                  diagnosis.divergence.domesticTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`d-${item.id}`}
                        className={`flex items-center justify-between px-3 py-1.5 ${
                          isTarget ? "bg-amber-50 font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-slate-900">
                          <span className="mr-2 font-bold text-emerald-800 tabular-nums">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-slate-500">데이터 없음</li>
                )}
              </ol>
            </div>
          </div>
        </section>

        {/* 4. Citation Channel Share Compact Bar Chart */}
        <section className="print-avoid-break mt-4 rounded-lg border border-slate-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-800">
              2. AI 인용 출처 채널 비중
            </h2>
            <span className="text-[10px] text-slate-500 tabular-nums">
              6개 AI 모델 실측 인용 기준
            </span>
          </div>
          {diagnosis.citations.topChannels.length > 0 ? (
            <div className="space-y-1.5">
              {diagnosis.citations.topChannels.slice(0, 5).map((ch) => (
                <div
                  key={ch.channel}
                  className="grid grid-cols-[120px_1fr_68px] items-center gap-2 text-[11px]"
                >
                  <span className="truncate font-semibold text-slate-700">
                    {ch.labelKo}
                  </span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                    />
                  </div>
                  <span className="text-right font-bold text-slate-900 tabular-nums">
                    {ch.sharePct.toFixed(1)}% ({ch.count})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">인용 출처 집계 없음</p>
          )}
        </section>

        {/* 5. 30-Day GEO Action Checklist (3 Items) */}
        <section className="print-avoid-break mt-4">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-800">
            3. 30일 GEO 실행 체크리스트 (우선순위 TOP 3)
          </h2>
          <div className="space-y-2">
            {top3Prescriptions.map((rx, idx) => {
              const pStyle = getPriorityStyle(rx.priority);
              return (
                <div
                  key={rx.id}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/40 p-2.5"
                >
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 border-slate-700 bg-white text-[10px]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${pStyle.badgeClass}`}
                      >
                        {rx.badgeKo}
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        {idx + 1}. {rx.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-700">
                      {rx.rationale}
                    </p>
                    {rx.actions[0] ? (
                      <p className="mt-0.5 text-[11px] font-medium text-slate-900">
                        실행: {rx.actions[0]}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Footer */}
        <footer className="mt-4 border-t border-slate-300 pt-2.5 text-[10px] text-slate-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-slate-700">
              Source: GenRank.com (API v2) · AI 맹점 지수·공략 기회 지수·GEO 처방전은
              동네AI처방(DevLuce) 독자 산출 지표입니다.
            </p>
            {shareUrl &&
            !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(shareUrl) ? (
              <p className="max-w-[260px] truncate text-slate-400">
                {shareUrl}
              </p>
            ) : (
              <p className="text-slate-400 tabular-nums">
                /report/{diagnosisKey}
              </p>
            )}
          </div>
        </footer>
      </article>
    </div>
  );
}
