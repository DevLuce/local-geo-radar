"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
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
    <div className="min-h-screen bg-[#EEF2F7] pb-12 print:min-h-0 print:bg-white print:pb-0">
      {/* Top Print-Hidden Control Bar */}
      <div className="sticky top-0 z-30 border-b border-[#EAEDF1] bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/diagnose/${encodeURIComponent(diagnosisKey)}`}
              prefetch={false}
              className="rounded-xl border border-[#E5E8EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#191F28] hover:bg-[#F2F4F7]"
            >
              ← 상세 진단
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-[#F2F4F7] px-3.5 py-2 text-xs font-semibold text-[#4E5968] hover:bg-[#E5E8EB]"
            >
              AI 추천 지도
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="report-agency-input">
              작성자 또는 대행사명 입력
            </label>
            <input
              id="report-agency-input"
              type="text"
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              placeholder="작성자·대행사명 (선택)"
              className="w-44 rounded-xl border border-transparent bg-[#F2F4F7] px-3 py-2 text-xs text-[#191F28] placeholder:text-[#8B95A1] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />

            <label className="sr-only" htmlFor="report-target-input">
              진단할 가게 이름 입력
            </label>
            <input
              id="report-target-input"
              type="text"
              value={targetBrand}
              onChange={(e) => setTargetBrand(e.target.value)}
              placeholder="진단할 가게 이름 (선택)"
              className="w-44 rounded-xl border border-transparent bg-[#F2F4F7] px-3 py-2 text-xs text-[#191F28] placeholder:text-[#8B95A1] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              PDF 저장 / 인쇄
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="rounded-xl border border-[#E5E8EB] bg-white px-4 py-2 text-xs font-semibold text-[#4E5968] hover:bg-[#F2F4F7] hover:text-[#191F28]"
            >
              {copied ? "링크를 복사했어요" : "공유 링크 복사"}
            </button>
          </div>
        </div>
      </div>

      {/* A4 Portrait 1-Page Print-Editorial Diagnostic Sheet */}
      <article className="print-sheet mx-auto mt-7 max-w-[210mm] rounded-2xl bg-white p-7 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.2)] sm:p-8 print:mt-0 print:rounded-none">
        {/* Masthead */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-[#191F28] pb-3.5">
          <div className="flex items-start gap-3">
            <BrandMark className="mt-0.5 h-9 w-9 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#191F28]">
                {diagnosis.regionName ?? diagnosis.regionSlug} ·{" "}
                {diagnosis.categoryName}
              </h1>
              <p className="mt-0.5 text-xs text-[#4E5968]">
                AI상권레이더 1페이지 상권 진단 리포트
                {diagnosis.questionText
                  ? ` · 실제 질문 "${diagnosis.questionText}"`
                  : ""}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            {agency.trim() ? (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E8EB] bg-[#F8FAFC] px-2.5 py-1 text-xs">
                <span className="text-[#6B7684]">작성</span>
                <span className="font-bold text-[#191F28]">
                  {agency.trim()}
                </span>
              </div>
            ) : (
              <span className="inline-block rounded-md bg-[#1E293B] px-2.5 py-1 font-data text-[10px] font-bold tracking-wide text-white">
                LOCAL AI RADAR
              </span>
            )}
            <p className="mt-1 font-data text-[11px] text-[#4E5968]">
              {diagnosis.weekStart} 기준
            </p>
            {normalizedTarget.length >= 2 ? (
              <p className="mt-0.5 text-[11px] font-semibold">
                {targetMatch ? (
                  <span className="text-[#059669]">
                    진단 대상 &ldquo;{targetMatch.name}&rdquo; 전체 #{targetMatch.rank}
                    위
                  </span>
                ) : (
                  <span className="text-[#BE123C]">
                    진단 대상 &ldquo;{targetBrand.trim()}&rdquo; 상위 추천 미노출
                  </span>
                )}
              </p>
            ) : null}
          </div>
        </header>

        {/* Hairline-Ruled 3-Column KPI Strip */}
        <section className="print-avoid-break mt-4 grid grid-cols-3 divide-x divide-[#EAEDF1] rounded-xl border border-[#EAEDF1] bg-[#F8FAFC]">
          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4E5968]">AI 추천 차이</span>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${divStyle.badgeClass}`}
              >
                {diagnosis.divergence.labelKo}
              </span>
            </div>
            <p className="mt-1 font-data text-2xl font-bold text-[#191F28]">
              {diagnosis.divergence.score}
              <span className="ml-0.5 text-xs font-normal text-[#8B95A1]">
                /100
              </span>
            </p>
            <p className="mt-0.5 text-[10px] text-[#6B7684]">
              해외 AI(4)와 네이버 AI(2)의 추천 차이
            </p>
          </div>

          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4E5968]">공략 기회 점수</span>
              <span
                className={`rounded border px-1.5 py-0.5 font-data text-[10px] font-bold ${oppStyle.badgeClass}`}
              >
                {diagnosis.opportunity.grade}등급
              </span>
            </div>
            <p className="mt-1 font-data text-2xl font-bold text-[#191F28]">
              {diagnosis.opportunity.score}
              <span className="ml-0.5 text-xs font-normal text-[#8B95A1]">
                /100
              </span>
            </p>
            <p className="mt-0.5 font-data text-[10px] text-[#6B7684]">
              격차 {diagnosis.opportunity.components.ciOverlapScore} · 엇갈림{" "}
              {diagnosis.opportunity.components.volatilityScore} · 분산{" "}
              {diagnosis.opportunity.components.fragmentationScore}
            </p>
          </div>

          <div className="px-3.5 py-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#4E5968]">가장 많이 참고한 곳</span>
              <span className="font-data text-[10px] font-medium text-[#6B7684]">
                총 {diagnosis.citations.totalCount}건
              </span>
            </div>
            <p className="mt-1 truncate text-lg font-bold text-[#191F28]">
              {topChannel?.labelKo ?? "참고 출처 없음"}
            </p>
            <p className="mt-0.5 font-data text-[10px] font-semibold text-[#2563EB]">
              {topChannel
                ? `전체 참고 출처의 ${topChannel.sharePct.toFixed(1)}% (${topChannel.count}건)`
                : "참고 출처 데이터 없음"}
            </p>
          </div>
        </section>

        {/* Global TOP 5 (Blue) vs Naver TOP 5 (Emerald) Comparison Table */}
        <section className="print-avoid-break mt-4">
          <div className="mb-1.5 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#191F28]">
              해외 AI 추천 TOP 5 vs 네이버 AI 추천 TOP 5
            </h2>
            <span className="text-[10px] text-[#6B7684]">
              최근 4주 실제 추천 집계 기준
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#E5E8EB] overflow-hidden rounded-lg border border-[#E5E8EB]">
            <div>
              <div className="border-b border-[#DBEAFE] bg-[#EFF6FF] px-3 py-1.5 text-[11px] font-bold text-[#1D4ED8]">
                해외 AI (ChatGPT · Claude · Gemini · Google)
              </div>
              <ol className="divide-y divide-[#F2F4F7] bg-white text-xs">
                {diagnosis.divergence.globalTop5.length > 0 ? (
                  diagnosis.divergence.globalTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`g-${item.id}`}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 ${
                          isTarget ? "bg-[#EFF6FF]/60 font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-[#191F28]">
                          <span className="mr-2 font-data font-bold text-[#2563EB]">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                        {isTarget ? (
                          <span className="shrink-0 rounded bg-[#191F28] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            우리 가게
                          </span>
                        ) : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-[#6B7684]">데이터 없음</li>
                )}
              </ol>
            </div>

            <div>
              <div className="border-b border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1.5 text-[11px] font-bold text-[#047857]">
                네이버 AI (네이버 AI 브리핑 · AI탭)
              </div>
              <ol className="divide-y divide-[#F2F4F7] bg-white text-xs">
                {diagnosis.divergence.domesticTop5.length > 0 ? (
                  diagnosis.divergence.domesticTop5.map((item) => {
                    const isTarget =
                      normalizedTarget.length >= 2 &&
                      item.name.toLowerCase().includes(normalizedTarget);
                    return (
                      <li
                        key={`d-${item.id}`}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 ${
                          isTarget ? "bg-[#ECFDF5]/70 font-bold" : ""
                        }`}
                      >
                        <span className="truncate text-[#191F28]">
                          <span className="mr-2 font-data font-bold text-[#059669]">
                            #{item.rank}
                          </span>
                          {item.name}
                        </span>
                        {isTarget ? (
                          <span className="shrink-0 rounded bg-[#191F28] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            우리 가게
                          </span>
                        ) : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-2 text-[#6B7684]">데이터 없음</li>
                )}
              </ol>
            </div>
          </div>
        </section>

        {/* Citation Channel Share Compact Bar Ledger */}
        <section className="print-avoid-break mt-4 border-t border-[#EAEDF1] pt-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#191F28]">
              AI가 추천할 때 참고한 곳 비중
            </h2>
            <span className="text-[10px] text-[#6B7684]">
              6개 AI 답변에서 참고한 사이트(도메인) 기준
            </span>
          </div>
          {diagnosis.citations.topChannels.length > 0 ? (
            <div className="space-y-1.5">
              {diagnosis.citations.topChannels.slice(0, 5).map((ch) => (
                <div
                  key={ch.channel}
                  className="grid grid-cols-[124px_1fr_72px] items-center gap-2.5 text-[11px]"
                >
                  <span className="truncate font-semibold text-[#4E5968]">
                    {ch.labelKo}
                  </span>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2F4F7]">
                    <div
                      className="h-full rounded-full bg-[#2563EB]"
                      style={{ width: `${Math.max(4, ch.sharePct)}%` }}
                    />
                  </div>
                  <span className="text-right font-data font-bold text-[#191F28]">
                    {ch.sharePct.toFixed(1)}% ({ch.count})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#6B7684]">참고 출처 집계 없음</p>
          )}
        </section>

        {/* 30-Day Execution Checklist (Top 3) */}
        <section className="print-avoid-break mt-4 border-t border-[#EAEDF1] pt-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-xs font-bold text-[#191F28]">
              앞으로 30일, 바로 실행할 체크리스트 (핵심 3가지)
            </h2>
            <span className="text-[10px] text-[#6B7684]">
              실제 데이터로 뽑은 우선 실행 과제
            </span>
          </div>
          <div className="divide-y divide-[#EAEDF1] rounded-lg border border-[#E5E8EB]">
            {top3Prescriptions.map((rx, idx) => {
              const pStyle = getPriorityStyle(rx.priority);
              return (
                <div
                  key={rx.id}
                  className="flex items-start gap-2.5 bg-white p-2.5"
                >
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 rounded-[3px] border-[1.5px] border-[#191F28] bg-white"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-[#6B7684]">
                          우선 과제 {idx + 1}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${pStyle.badgeClass}`}
                        >
                          {rx.badgeKo}
                        </span>
                        <span className="text-xs font-bold text-[#191F28]">
                          {rx.title}
                        </span>
                      </div>
                      <span className="font-data text-[10px] text-[#8B95A1]">
                        담당: _______ · 목표일: ___/___
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#4E5968]">
                      {rx.rationale}
                    </p>
                    {rx.actions[0] ? (
                      <p className="mt-0.5 text-[11px] font-semibold text-[#191F28]">
                        바로 할 일: {rx.actions[0]}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Crisp 1-Line Editorial Print Footer */}
        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#191F28] pt-2.5 text-[10px] text-[#4E5968]">
          <p className="font-semibold text-[#191F28]">
            출처: GenRank.com{" "}
            <span className="font-normal text-[#4E5968]">
              (Source: GenRank.com) · AI 추천 차이·공략 기회 점수·실행 전략은
              AI상권레이더(DevLuce) 자체 계산 지표
            </span>
          </p>
          <p className="font-code text-[#6B7684]">
            {isLocalhostUrl
              ? `ID: ${diagnosisKey}`
              : shareUrl.replace(/^https?:\/\//, "")}
          </p>
        </footer>
      </article>
    </div>
  );
}
