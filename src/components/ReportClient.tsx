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

  const isLocalhostUrl =
    !shareUrl || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(shareUrl);

  return (
    <div className="min-h-screen bg-[#ECE9E2] pb-12 print:min-h-0 print:bg-white print:pb-0">
      {/* Top Print-Hidden Control Bar */}
      <div className="sticky top-0 z-30 border-b border-[#DCD7CD] bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/diagnose/${encodeURIComponent(diagnosisKey)}`}
              prefetch={false}
              className="rounded-lg border border-[#D8D3C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#14161A] hover:bg-[#F7F5F0]"
            >
              ← 상세 진단
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-[#E4E0D8] bg-[#F7F5F0] px-3 py-1.5 text-xs font-semibold text-[#4A505A] hover:bg-[#EFECE5]"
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
              className="w-44 rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 py-1.5 text-xs text-[#14161A] placeholder:text-[#6C727E] focus:border-[#14161A] focus:bg-white focus:outline-none"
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
              className="w-40 rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 py-1.5 text-xs text-[#14161A] placeholder:text-[#6C727E] focus:border-[#14161A] focus:bg-white focus:outline-none"
            />

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-[#14161A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2B3038]"
            >
              PDF 저장 / 인쇄
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="rounded-lg border border-[#D8D3C8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14161A] hover:bg-[#F7F5F0]"
            >
              {copied ? "공유 링크 복사됨" : "공유 링크 복사"}
            </button>
          </div>
        </div>
      </div>

      {/* A4 Portrait 1-Page Print-Editorial Diagnostic Sheet */}
      <article className="print-sheet mx-auto mt-6 max-w-[210mm] rounded border border-[#D8D3C8] bg-white p-7 shadow-[0_14px_38px_-22px_rgba(20,22,26,0.28)] sm:p-8 print:mt-0 print:rounded-none">
        {/* Masthead (No Eyebrow Above H1; RX Monogram + Title + Right Meta Block) */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-[#14161A] pb-3.5">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#14161A] text-white"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 17V6h4.5a3 3 0 0 1 0 6H5" />
                <path d="M9.5 12 18 19" />
                <path d="M18 12l-5 7" />
              </svg>
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#14161A]">
                {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
                {diagnosis.categoryName}
              </h1>
              <p className="mt-0.5 text-xs text-[#4A505A]">
                동네AI처방 1페이지 로컬 AI 상권 진단 리포트
                {diagnosis.questionText
                  ? ` · 실측 질문 "${diagnosis.questionText}"`
                  : ""}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            {agency.trim() ? (
              <div className="inline-flex items-center gap-1.5 rounded border border-[#D8D3C8] bg-[#F7F5F0] px-2.5 py-1 text-xs">
                <span className="text-[#6C727E]">Prepared by</span>
                <span className="font-bold text-[#14161A]">
                  {agency.trim()}
                </span>
              </div>
            ) : (
              <span className="inline-block rounded bg-[#14161A] px-2.5 py-1 font-data text-[10px] font-bold tracking-wide text-white">
                LOCAL GEO RADAR
              </span>
            )}
            <p className="mt-1 font-data text-[11px] text-[#4A505A]">
              기준 주간 {diagnosis.weekStart}
              {diagnosis.methodologyVersion
                ? ` · GenRank v${diagnosis.methodologyVersion}`
                : ""}
            </p>
            {normalizedTarget.length >= 2 ? (
              <p className="mt-0.5 text-[11px] font-semibold">
                {targetMatch ? (
                  <span className="text-[#0F6E66]">
                    타깃 &ldquo;{targetMatch.name}&rdquo; 종합 #{targetMatch.rank}
                    위 확인
                  </span>
                ) : (
                  <span className="text-[#A82721]">
                    타깃 &ldquo;{targetBrand.trim()}&rdquo; 상위권 미노출
                  </span>
                )}
              </p>
            ) : null}
          </div>
        </header>

        {/* Hairline-Ruled 3-Column KPI Ledger Strip */}
        <section className="print-avoid-break mt-4 grid grid-cols-3 divide-x divide-[#E4E0D8] border-y border-[#E4E0D8] bg-[#FAF8F4]/70">
          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4A505A]">AI 맹점 지수</span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${divStyle.badgeClass}`}
              >
                {diagnosis.divergence.labelKo}
              </span>
            </div>
            <p className="mt-1 font-data text-2xl font-bold text-[#14161A]">
              {diagnosis.divergence.score}
              <span className="ml-0.5 text-xs font-normal text-[#6C727E]">
                /100
              </span>
            </p>
            <p className="mt-0.5 text-[10px] text-[#6C727E]">
              해외 AI(4) vs 네이버 AI(2) 괴리
            </p>
          </div>

          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4A505A]">공략 기회 지수</span>
              <span
                className={`rounded border px-1.5 py-0.5 font-data text-[10px] font-bold ${oppStyle.badgeClass}`}
              >
                {diagnosis.opportunity.grade}등급
              </span>
            </div>
            <p className="mt-1 font-data text-2xl font-bold text-[#14161A]">
              {diagnosis.opportunity.score}
              <span className="ml-0.5 text-xs font-normal text-[#6C727E]">
                /100
              </span>
            </p>
            <p className="mt-0.5 font-data text-[10px] text-[#6C727E]">
              경합 {diagnosis.opportunity.components.ciOverlapScore} · 분산{" "}
              {diagnosis.opportunity.components.volatilityScore} · 비독점{" "}
              {diagnosis.opportunity.components.fragmentationScore}
            </p>
          </div>

          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4A505A]">최다 인용 채널</span>
              <span className="font-data text-[10px] font-medium text-[#6C727E]">
                총 {diagnosis.citations.totalCount}건
              </span>
            </div>
            <p className="mt-1 truncate text-lg font-bold text-[#14161A]">
              {topChannel?.labelKo ?? "집계 없음"}
            </p>
            <p className="mt-0.5 font-data text-[10px] font-semibold text-[#244A70]">
              {topChannel
                ? `전체 인용의 ${topChannel.sharePct.toFixed(1)}% (${topChannel.count}건)`
                : "인용 데이터 없음"}
            </p>
          </div>
        </section>

        {/* Unified Single-Frame Global TOP 5 vs Naver TOP 5 Comparison Table */}
        <section className="print-avoid-break mt-4">
          <div className="mb-1.5 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#14161A]">
              해외 AI TOP 5 vs 국내 네이버 AI TOP 5 추천 비교
            </h2>
            <span className="text-[10px] text-[#6C727E]">
              4주 실측 패널 가중 집계 기준
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#D8D3C8] overflow-hidden rounded border border-[#D8D3C8]">
            <div>
              <div className="border-b border-[#D8D3C8] bg-[#F0F5FA] px-3 py-1.5 text-[11px] font-bold text-[#1E3F62]">
                해외 AI 그룹 (ChatGPT · Claude · Gemini · Google)
              </div>
              <ol className="divide-y divide-[#EFECE5] bg-white text-xs">
                {diagnosis.divergence.globalTop5.length > 0 ? (
                  diagnosis.divergence.globalTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`g-${item.id}`}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 ${
                          isTarget ? "bg-[#F7F5F0] font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-[#14161A]">
                          <span className="mr-2 font-data font-bold text-[#244A70]">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                        {isTarget ? (
                          <span className="shrink-0 rounded bg-[#14161A] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            타깃
                          </span>
                        ) : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-[#6C727E]">데이터 없음</li>
                )}
              </ol>
            </div>

            <div>
              <div className="border-b border-[#D8D3C8] bg-[#EEF7F6] px-3 py-1.5 text-[11px] font-bold text-[#0D5B54]">
                국내 네이버 AI 그룹 (네이버 AI 브리핑 · AI탭)
              </div>
              <ol className="divide-y divide-[#EFECE5] bg-white text-xs">
                {diagnosis.divergence.domesticTop5.length > 0 ? (
                  diagnosis.divergence.domesticTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`d-${item.id}`}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 ${
                          isTarget ? "bg-[#F7F5F0] font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-[#14161A]">
                          <span className="mr-2 font-data font-bold text-[#0F6E66]">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                        {isTarget ? (
                          <span className="shrink-0 rounded bg-[#14161A] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            타깃
                          </span>
                        ) : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-[#6C727E]">데이터 없음</li>
                )}
              </ol>
            </div>
          </div>
        </section>

        {/* Citation Channel Share Compact Bar Ledger (Unified #244A70) */}
        <section className="print-avoid-break mt-4 border-t border-[#E4E0D8] pt-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#14161A]">
              AI 인용 출처 채널 비중
            </h2>
            <span className="text-[10px] text-[#6C727E]">
              6개 AI 모델 응답별 고유 도메인 집계 기준
            </span>
          </div>
          {diagnosis.citations.topChannels.length > 0 ? (
            <div className="space-y-1.5">
              {diagnosis.citations.topChannels.slice(0, 5).map((ch) => (
                <div
                  key={ch.channel}
                  className="grid grid-cols-[124px_1fr_72px] items-center gap-2.5 text-[11px]"
                >
                  <span className="truncate font-semibold text-[#343A44]">
                    {ch.labelKo}
                  </span>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                    <div
                      className="h-full rounded-full bg-[#244A70]"
                      style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                    />
                  </div>
                  <span className="text-right font-data font-bold text-[#14161A]">
                    {ch.sharePct.toFixed(1)}% ({ch.count})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#6C727E]">인용 출처 집계 없음</p>
          )}
        </section>

        {/* 30-Day GEO Execution Checklist (Rx 01 ~ Rx 03) */}
        <section className="print-avoid-break mt-4 border-t border-[#E4E0D8] pt-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#14161A]">
              30일 GEO 실행 처방 체크리스트 (우선순위 TOP 3)
            </h2>
            <span className="text-[10px] text-[#6C727E]">
              실측 지표 기반 결정론적 처방
            </span>
          </div>
          <div className="divide-y divide-[#E4E0D8] rounded border border-[#D8D3C8]">
            {top3Prescriptions.map((rx, idx) => {
              const pStyle = getPriorityStyle(rx.priority);
              return (
                <div
                  key={rx.id}
                  className="flex items-start gap-2.5 bg-white p-2.5"
                >
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 rounded-[2px] border-[1.5px] border-[#14161A] bg-white"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-data text-[10px] font-bold text-[#6C727E]">
                          Rx 0{idx + 1}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${pStyle.badgeClass}`}
                        >
                          {rx.badgeKo}
                        </span>
                        <span className="text-xs font-bold text-[#14161A]">
                          {rx.title}
                        </span>
                      </div>
                      <span className="font-data text-[10px] text-[#8B857B]">
                        담당: _______ · 목표일: ___/___
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#4A505A]">
                      {rx.rationale}
                    </p>
                    {rx.actions[0] ? (
                      <p className="mt-0.5 text-[11px] font-semibold text-[#14161A]">
                        실행: {rx.actions[0]}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Crisp 1-Line Editorial Print Footer */}
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#14161A] pt-2.5 text-[10px] text-[#4A505A]">
          <p className="font-semibold text-[#14161A]">
            Source: GenRank.com (API v2){" "}
            <span className="font-normal text-[#4A505A]">
              · AI 맹점 지수·공략 기회 지수·GEO 처방전은 동네AI처방(DevLuce) 독자
              산출 지표
            </span>
          </p>
          <p className="font-data text-[#6C727E]">
            {isLocalhostUrl
              ? `ID: ${diagnosisKey}`
              : shareUrl.replace(/^https?:\/\//, "")}
          </p>
        </footer>
      </article>
    </div>
  );
}
