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
    radiusDelta: item.opportunityGrade === "S" ? 1 : 0,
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
    metricMode === "divergence" ? "#FBEAE8" : "#E6F4F2";
  const highlightStroke =
    metricMode === "divergence" ? "#C4342D" : "#0F6E66";

  return (
    <div className="space-y-3">
      <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1.08fr)]">
        {/* National South Korea Official Administrative Map (KOSTAT WGS84) */}
        <div className="flex flex-col rounded-xl border border-[#E4E0D8] bg-[#EDF2F6] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap font-semibold text-[#14161A]">
              전국 17개 시·도 지도
            </span>
            <span className="whitespace-nowrap text-[#4A505A]">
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
                    stroke={isActive ? highlightStroke : "#C2BBB0"}
                    strokeWidth={isActive ? 1.15 : 0.75}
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
                rx="3"
                fill="#E6EEF4"
                fillOpacity="0.85"
                stroke="#B8C4CE"
                strokeWidth="0.7"
                strokeDasharray="2.5 1.8"
              />
              {ULLEUNGDO_INSET_PATH ? (
                <path
                  d={ULLEUNGDO_INSET_PATH}
                  fill="#FFFFFF"
                  stroke="#9C9589"
                  strokeWidth="0.8"
                />
              ) : null}
              <circle cx="301" cy="121" r="1.4" fill="#9C9589" />
              <circle cx="303.8" cy="121.4" r="1.1" fill="#9C9589" />
              <text
                x="288"
                y="105"
                textAnchor="middle"
                fontSize="7.2"
                fontWeight="600"
                fill="#5A6672"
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
                rx="3"
                fill="#244A70"
                fillOpacity="0.09"
                stroke="#244A70"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <rect
                x={CAPITAL_ZOOM_RECT.x - 10}
                y={CAPITAL_ZOOM_RECT.y - 16}
                width="64"
                height="13.5"
                rx="2.5"
                fill="#244A70"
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
              const { fill, stroke, radiusDelta } = getPinStyle(item, metricMode);
              const anchor = projectNational(item.lng, item.lat);
              const offset = NATIONAL_CALLOUT_OFFSETS[item.regionSlug] ?? {
                dx: 0,
                dy: 0,
              };
              const hasLeader = offset.dx !== 0 || offset.dy !== 0;
              const badgeX = anchor.x + offset.dx;
              const badgeY = anchor.y + offset.dy;
              const r = (isSelected ? 12 : 10.5) + radiusDelta;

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
                        stroke="#4A505A"
                        strokeWidth="1"
                        strokeDasharray="2 1.5"
                      />
                      <circle
                        cx={anchor.x}
                        cy={anchor.y}
                        r="3"
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                    </>
                  ) : null}

                  <g transform={`translate(${badgeX}, ${badgeY})`}>
                    {isSelected ? (
                      <circle
                        r={r + 3.5}
                        fill="none"
                        stroke="#14161A"
                        strokeWidth="2"
                      />
                    ) : null}
                    <circle
                      r={r}
                      fill={fill}
                      stroke={isSelected ? "#FFFFFF" : stroke}
                      strokeWidth={isSelected ? 1.8 : 1}
                    />
                    <text
                      y="3.2"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {value}
                    </text>
                    <rect
                      x="-18"
                      y={String(r + 2.5)}
                      width="36"
                      height="13.5"
                      rx="3"
                      fill={isSelected ? "#14161A" : "#FFFFFF"}
                      stroke={isSelected ? "#14161A" : "#C8C3B8"}
                      strokeWidth="0.9"
                    />
                    <text
                      y={String(r + 12)}
                      textAnchor="middle"
                      fontSize="8.3"
                      fontWeight="700"
                      fill={isSelected ? "#FFFFFF" : "#14161A"}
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
        <div className="flex flex-col rounded-xl border border-[#E4E0D8] bg-[#EDF2F6] p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="whitespace-nowrap font-semibold text-[#14161A]">
              서울 25구 · 수도권 지도
            </span>
            <span className="whitespace-nowrap font-data text-[#4A505A]">
              {capitalItems.length}개 상권 · 한강 경계
            </span>
          </div>

          <svg
            viewBox={`0 0 ${CAPITAL_MAP_VIEWBOX.width} ${CAPITAL_MAP_VIEWBOX.height}`}
            className="my-auto h-auto w-full select-none rounded-lg border border-[#D4DDE5] bg-[#EDF2F6]"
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
                      fill={isActive ? highlightFill : "#F4F1EA"}
                      stroke={isActive ? highlightStroke : "#D5CFC3"}
                      strokeWidth={isActive ? 1.2 : 0.75}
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
                      stroke={isActive ? highlightStroke : "#B8B1A4"}
                      strokeWidth={isActive ? 1.4 : 0.85}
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
                stroke="#BCD5E8"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={HAN_RIVER_PATH}
                fill="none"
                stroke="#D9EAF6"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Layer 4: Crisp Seoul Metropolitan Outer Boundary */}
              {SEOUL_OUTLINE_PATH ? (
                <path
                  d={SEOUL_OUTLINE_PATH}
                  fill="none"
                  stroke="#5E584E"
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
                fill="#7D766B"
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
                fill="#7A8692"
              >
                인천
              </text>
              <text
                x="294"
                y="246"
                textAnchor="middle"
                fontSize="8"
                fontWeight="600"
                fill="#8B8478"
              >
                경기도
              </text>

              {/* Layer 5: Exact WGS84 Capital Area Pins */}
              {capitalItems.map((item) => {
                const isSelected = item.diagnosisKey === selectedKey;
                const value = getMetricValue(item, metricMode);
                const { fill, stroke, radiusDelta } = getPinStyle(
                  item,
                  metricMode,
                );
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
                        ? "AI 맹점 지수"
                        : "공략 기회 지수"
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
                          stroke="#343A44"
                          strokeWidth="1.1"
                          strokeDasharray="2.2 1.6"
                        />
                        <circle
                          cx={anchor.x}
                          cy={anchor.y}
                          r="3.4"
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth="1.3"
                        />
                      </>
                    ) : null}

                    <g transform={`translate(${badgeX}, ${badgeY})`}>
                      {isSelected ? (
                        <circle
                          r={r + 3.5}
                          fill="none"
                          stroke="#14161A"
                          strokeWidth="2.1"
                        />
                      ) : null}
                      <circle
                        r={r}
                        fill={fill}
                        stroke={isSelected ? "#FFFFFF" : stroke}
                        strokeWidth={isSelected ? 1.8 : 1}
                      />
                      <text
                        y="3.3"
                        textAnchor="middle"
                        fontSize="8.6"
                        fontWeight="700"
                        fill="#FFFFFF"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {value}
                      </text>
                      <rect
                        x="-18"
                        y={String(r + 2.5)}
                        width="36"
                        height="13.8"
                        rx="3"
                        fill={isSelected ? "#14161A" : "#FFFFFF"}
                        stroke={isSelected ? "#14161A" : "#C8C3B8"}
                        strokeWidth="0.9"
                      />
                      <text
                        y={String(r + 12.2)}
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill={isSelected ? "#FFFFFF" : "#14161A"}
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E0D8] bg-[#F7F5F0] px-3.5 py-2 text-[11px] text-[#4A505A]">
        {metricMode === "divergence" ? (
          <>
            <span className="font-semibold text-[#14161A]">
              AI 추천 차이 (행정구역 경계: 통계청 KOSTAT)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8F1D18]" />
                95+ 매우 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C4342D]" />
                82~94 아주 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#DC6346]" />
                70~81 큼
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C77B18]" />
                40~69 보통
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0F6E66]" />
                0~39 비슷
              </span>
            </div>
          </>
        ) : (
          <>
            <span className="font-semibold text-[#14161A]">
              공략 기회 등급 (행정구역 경계: 통계청 KOSTAT)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0F6E66]" />
                S (80+ 매우 쉬움)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#244A70]" />
                A (60~79 좋음)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C77B18]" />
                B (40~59 보통)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6C727E]" />
                C (&lt;40 치열함)
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
