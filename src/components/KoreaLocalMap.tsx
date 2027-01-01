"use client";

import { useState } from "react";
import {
  getGraduatedDivergencePin,
  getOpportunityStyle,
} from "@/components/score-styles";
import type { RegionOverviewItem } from "@/lib/genrank/types";
import {
  CAPITAL_MAP_VIEWBOX,
  CAPITAL_SURROUNDING_PATHS,
  CAPITAL_ZOOM_RECT,
  HAN_RIVER_PATH,
  KOREA_PROVINCE_PATHS,
  NATIONAL_MAP_VIEWBOX,
  SEOUL_DISTRICT_PATHS,
  SEOUL_OUTLINE_PATH,
  ULLEUNGDO_INSET_PATH,
  projectCapital,
  projectNational,
} from "@/lib/geo/korea-map-paths";

export type MapMetricMode = "divergence" | "opportunity";

interface KoreaLocalMapProps {
  items: RegionOverviewItem[];
  selectedKey: string | null;
  metricMode: MapMetricMode;
  onSelect: (diagnosisKey: string) => void;
}

/**
 * Minimal callout offsets (with crisp cartographic leader lines back to the
 * exact WGS84 anchor dot) ONLY for ultra-adjacent hubs so zero badges overlap.
 */
const NATIONAL_CALLOUT_OFFSETS: Record<string, { dx: number; dy: number }> = {
  cheongju: { dx: 24, dy: -13 },
  daejeon: { dx: -24, dy: 14 },
  jeju: { dx: 42, dy: 0 },
};

const CAPITAL_CALLOUT_OFFSETS: Record<string, { dx: number; dy: number }> = {
  "seoul-gangnam": { dx: 0, dy: -34 },
  "seoul-songpa": { dx: 46, dy: -2 },
  "seoul-seocho": { dx: -34, dy: 24 },
};

function getMetricValue(item: RegionOverviewItem, mode: MapMetricMode): number {
  return mode === "divergence" ? item.divergenceScore : item.opportunityScore;
}

function getPinStyle(
  item: RegionOverviewItem,
  mode: MapMetricMode,
): { fill: string; stroke: string; radiusDelta: number } {
  if (mode === "divergence") {
    return getGraduatedDivergencePin(item.divergenceScore);
  }
  const s = getOpportunityStyle(item.opportunityGrade);
  return {
    fill: s.pinFill,
    stroke: s.pinStroke,
    radiusDelta: item.opportunityGrade === "S" ? 0.8 : 0,
  };
}

export function KoreaLocalMap({
  items,
  selectedKey,
  metricMode,
  onSelect,
}: KoreaLocalMapProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const capitalItems = items.filter(
    (item) =>
      item.macroRegion === "seoul" || item.macroRegion === "gyeonggi_incheon",
  );
  const regionalItems = items.filter(
    (item) =>
      item.macroRegion !== "seoul" && item.macroRegion !== "gyeonggi_incheon",
  );

  const activeItem =
    items.find((i) => i.diagnosisKey === (hoveredKey ?? selectedKey)) ?? null;
  const activeProvinceCode = activeItem?.provinceCode ?? null;
  const activeRegionSlug = activeItem?.regionSlug ?? null;

  const highlightFill =
    metricMode === "divergence" ? "#DBEAFE" : "#D1FAE5";
  const highlightStroke =
    metricMode === "divergence" ? "#2563EB" : "#059669";

  return (
    <div className="space-y-3.5">
      <div className="grid items-stretch gap-3.5 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1.08fr)]">
        {/* National South Korea Official Administrative Map (KOSTAT WGS84) */}
        <div className="flex flex-col rounded-2xl border border-[#E2EAF4] bg-[#EEF4FB] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap font-semibold text-[#191F28]">
              전국 17개 시·도 지도
            </span>
            <span className="whitespace-nowrap text-[#4E5968]">
              지역 클릭 시 요약 갱신
            </span>
          </div>

          <svg
            viewBox={`0 0 ${NATIONAL_MAP_VIEWBOX.width} ${NATIONAL_MAP_VIEWBOX.height}`}
            className="mx-auto my-auto h-auto w-full max-w-[320px] select-none"
            role="img"
            aria-label="대한민국 지역별 AI 지표 지도"
          >
            {/* 17 Official Province Polygons */}
            <g>
              {KOREA_PROVINCE_PATHS.map((province) => {
                const isActive = province.code === activeProvinceCode;
                return (
                  <path
                    key={province.code}
                    d={province.d}
                    fill={isActive ? highlightFill : "#FFFFFF"}
                    stroke={isActive ? highlightStroke : "#CBD5E1"}
                    strokeWidth={isActive ? 1.25 : 0.8}
                    strokeLinejoin="round"
                    className="transition-colors duration-150"
                  />
                );
              })}
            </g>

            {/* Official Ulleungdo & Dokdo East Sea Inset Frame */}
            <g aria-label="울릉도 및 독도">
              <rect
                x="264"
                y="94"
                width="48"
                height="44"
                rx="4"
                fill="#E6EFF9"
                fillOpacity="0.9"
                stroke="#BFCEE0"
                strokeWidth="0.75"
                strokeDasharray="2.5 1.8"
              />
              {ULLEUNGDO_INSET_PATH ? (
                <path
                  d={ULLEUNGDO_INSET_PATH}
                  fill="#FFFFFF"
                  stroke="#94A3B8"
                  strokeWidth="0.85"
                />
              ) : null}
              <circle cx="301" cy="121" r="1.4" fill="#94A3B8" />
              <circle cx="303.8" cy="121.4" r="1.1" fill="#94A3B8" />
              <text
                x="288"
                y="105"
                textAnchor="middle"
                fontSize="7.2"
                fontWeight="600"
                fill="#475569"
              >
                울릉도·독도
              </text>
            </g>

            {/* Exact Mathematically Projected Capital Area Zoom Frame */}
            <g>
              <rect
                x={CAPITAL_ZOOM_RECT.x}
                y={CAPITAL_ZOOM_RECT.y}
                width={CAPITAL_ZOOM_RECT.width}
                height={CAPITAL_ZOOM_RECT.height}
                rx="4"
                fill="#2563EB"
                fillOpacity="0.08"
                stroke="#2563EB"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <rect
                x={CAPITAL_ZOOM_RECT.x - 10}
                y={CAPITAL_ZOOM_RECT.y - 16}
                width="64"
                height="13.5"
                rx="3"
                fill="#2563EB"
              />
              <text
                x={CAPITAL_ZOOM_RECT.x + 22}
                y={CAPITAL_ZOOM_RECT.y - 6.8}
                textAnchor="middle"
                fontSize="7.5"
                fontWeight="700"
                fill="#FFFFFF"
              >
                수도권 ({capitalItems.length}) 확대
              </text>
            </g>

            {/* Exact WGS84 Regional Pins */}
            {regionalItems.map((item) => {
              const isSelected = item.diagnosisKey === selectedKey;
              const value = getMetricValue(item, metricMode);
              const { fill, radiusDelta } = getPinStyle(item, metricMode);
              const anchor = projectNational(item.lng, item.lat);
              const offset = NATIONAL_CALLOUT_OFFSETS[item.regionSlug] ?? {
                dx: 0,
                dy: 0,
              };
              const hasLeader = offset.dx !== 0 || offset.dy !== 0;
              const badgeX = anchor.x + offset.dx;
              const badgeY = anchor.y + offset.dy;
              const r = (isSelected ? 12 : 10.6) + radiusDelta;

              return (
                <g
                  key={item.diagnosisKey}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.regionName} ${item.industryName} ${
                    metricMode === "divergence"
                      ? "AI 추천 차이"
                      : "공략 기회 점수"
                  } ${value}점`}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(item.diagnosisKey)}
                  onMouseEnter={() => setHoveredKey(item.diagnosisKey)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(item.diagnosisKey);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {hasLeader ? (
                    <>
                      <line
                        x1={anchor.x}
                        y1={anchor.y}
                        x2={badgeX}
                        y2={badgeY}
                        stroke="#64748B"
                        strokeWidth="1"
                        strokeDasharray="2 1.5"
                      />
                      <circle
                        cx={anchor.x}
                        cy={anchor.y}
                        r="3.2"
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                    </>
                  ) : null}

                  <g transform={`translate(${badgeX}, ${badgeY})`}>
                    {isSelected ? (
                      <circle
                        r={r + 3.6}
                        fill="none"
                        stroke="#191F28"
                        strokeWidth="2"
                      />
                    ) : null}
                    <circle
                      r={r}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      y="3.1"
                      textAnchor="middle"
                      fontSize="8.6"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {value}
                    </text>
                    <rect
                      x="-18"
                      y={String(r + 2.8)}
                      width="36"
                      height="13.8"
                      rx="4"
                      fill={isSelected ? "#191F28" : "#FFFFFF"}
                      stroke={isSelected ? "#191F28" : "#CBD5E1"}
                      strokeWidth="0.9"
                    />
                    <text
                      y={String(r + 12.2)}
                      textAnchor="middle"
                      fontSize="8.3"
                      fontWeight="700"
                      fill={isSelected ? "#FFFFFF" : "#191F28"}
                    >
                      {item.shortRegionName}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Seoul 25-Gu + Gyeonggi/Incheon + Real Han River Zoomed Map */}
        <div className="flex flex-col rounded-2xl border border-[#E2EAF4] bg-[#EEF4FB] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap font-semibold text-[#191F28]">
              서울 25구 · 수도권 지도
            </span>
            <span className="whitespace-nowrap font-data text-[#4E5968]">
              {capitalItems.length}개 상권 · 한강 경계
            </span>
          </div>

          <svg
            viewBox={`0 0 ${CAPITAL_MAP_VIEWBOX.width} ${CAPITAL_MAP_VIEWBOX.height}`}
            className="my-auto h-auto w-full select-none rounded-xl border border-[#DCE6F2] bg-[#EEF4FB]"
            role="img"
            aria-label="서울 및 수도권 확대 지도"
          >
            <defs>
              <clipPath id="capital-map-clip">
                <rect
                  x="0"
                  y="0"
                  width={CAPITAL_MAP_VIEWBOX.width}
                  height={CAPITAL_MAP_VIEWBOX.height}
                />
              </clipPath>
            </defs>

            <g clipPath="url(#capital-map-clip)">
              {/* Layer 1: Surrounding Gyeonggi & Incheon Municipalities */}
              <g>
                {CAPITAL_SURROUNDING_PATHS.map((muni) => {
                  const isActive =
                    muni.regionSlug !== null &&
                    muni.regionSlug === activeRegionSlug;
                  return (
                    <path
                      key={muni.code}
                      d={muni.d}
                      fill={isActive ? highlightFill : "#F8FAFC"}
                      stroke={isActive ? highlightStroke : "#E2E8F0"}
                      strokeWidth={isActive ? 1.3 : 0.8}
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    />
                  );
                })}
              </g>

              {/* Layer 2: Official Seoul 25 Districts */}
              <g>
                {SEOUL_DISTRICT_PATHS.map((gu) => {
                  const isActive =
                    gu.regionSlug !== null &&
                    gu.regionSlug === activeRegionSlug;
                  return (
                    <path
                      key={gu.code}
                      d={gu.d}
                      fill={isActive ? highlightFill : "#FFFFFF"}
                      stroke={isActive ? highlightStroke : "#CBD5E1"}
                      strokeWidth={isActive ? 1.5 : 0.85}
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    />
                  );
                })}
              </g>

              {/* Layer 3: Real WGS84 Han River Course */}
              <path
                d={HAN_RIVER_PATH}
                fill="none"
                stroke="#BFDBFE"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={HAN_RIVER_PATH}
                fill="none"
                stroke="#EFF6FF"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Layer 4: Crisp Seoul Metropolitan Outer Boundary */}
              {SEOUL_OUTLINE_PATH ? (
                <path
                  d={SEOUL_OUTLINE_PATH}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Quiet Geographic Watermark Labels */}
              <text
                x="185"
                y="62"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#64748B"
                letterSpacing="0.06em"
              >
                서울특별시
              </text>
              <text
                x="56"
                y="150"
                textAnchor="middle"
                fontSize="8"
                fontWeight="600"
                fill="#64748B"
              >
                인천
              </text>
              <text
                x="294"
                y="246"
                textAnchor="middle"
                fontSize="8"
                fontWeight="600"
                fill="#64748B"
              >
                경기도
              </text>

              {/* Layer 5: Exact WGS84 Capital Area Pins */}
              {capitalItems.map((item) => {
                const isSelected = item.diagnosisKey === selectedKey;
                const value = getMetricValue(item, metricMode);
                const { fill, radiusDelta } = getPinStyle(item, metricMode);
                const anchor = projectCapital(item.lng, item.lat);
                const offset = CAPITAL_CALLOUT_OFFSETS[item.regionSlug] ?? {
                  dx: 0,
                  dy: 0,
                };
                const hasLeader = offset.dx !== 0 || offset.dy !== 0;
                const badgeX = anchor.x + offset.dx;
                const badgeY = anchor.y + offset.dy;
                const r = (isSelected ? 12.2 : 10.8) + radiusDelta;

                return (
                  <g
                    key={item.diagnosisKey}
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.regionName} ${item.industryName} ${
                      metricMode === "divergence"
                        ? "AI 추천 차이"
                        : "공략 기회 점수"
                    } ${value}점`}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(item.diagnosisKey)}
                    onMouseEnter={() => setHoveredKey(item.diagnosisKey)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(item.diagnosisKey);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {hasLeader ? (
                      <>
                        <line
                          x1={anchor.x}
                          y1={anchor.y}
                          x2={badgeX}
                          y2={badgeY}
                          stroke="#64748B"
                          strokeWidth="1.1"
                          strokeDasharray="2.2 1.6"
                        />
                        <circle
                          cx={anchor.x}
                          cy={anchor.y}
                          r="3.4"
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                      </>
                    ) : null}

                    <g transform={`translate(${badgeX}, ${badgeY})`}>
                      {isSelected ? (
                        <circle
                          r={r + 3.6}
                          fill="none"
                          stroke="#191F28"
                          strokeWidth="2.1"
                        />
                      ) : null}
                      <circle
                        r={r}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        y="3.2"
                        textAnchor="middle"
                        fontSize="8.7"
                        fontWeight="700"
                        fill="#FFFFFF"
                      >
                        {value}
                      </text>
                      <rect
                        x="-18"
                        y={String(r + 2.8)}
                        width="36"
                        height="14"
                        rx="4"
                        fill={isSelected ? "#191F28" : "#FFFFFF"}
                        stroke={isSelected ? "#191F28" : "#CBD5E1"}
                        strokeWidth="0.9"
                      />
                      <text
                        y={String(r + 12.4)}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill={isSelected ? "#FFFFFF" : "#191F28"}
                      >
                        {item.shortRegionName}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Unified Compact Graduated Legend & Map Boundary Attribution */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAEDF1] bg-[#F8FAFC] px-4 py-2.5 text-[11px] text-[#4E5968]">
        {metricMode === "divergence" ? (
          <>
            <span className="font-semibold text-[#191F28]">
              AI 추천 차이 (행정구역 경계: 통계청 KOSTAT)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#BE123C]" />
                95+ 매우 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" />
                82~94 아주 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
                70~81 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                40~69 보통
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                0~39 비슷
              </span>
            </div>
          </>
        ) : (
          <>
            <span className="font-semibold text-[#191F28]">
              공략 기회 등급 (행정구역 경계: 통계청 KOSTAT)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                S (80+ 매우 쉬움)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                A (60~79 좋음)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
                B (40~59 보통)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6B7684]" />
                C (&lt;40 치열함)
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
