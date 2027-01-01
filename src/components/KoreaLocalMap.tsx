"use client";

import {
  getDivergenceStyle,
  getOpportunityStyle,
} from "@/components/score-styles";
import type { RegionOverviewItem } from "@/lib/genrank/types";

export type MapMetricMode = "divergence" | "opportunity";

interface KoreaLocalMapProps {
  items: RegionOverviewItem[];
  selectedKey: string | null;
  metricMode: MapMetricMode;
  onSelect: (diagnosisKey: string) => void;
}

/**
 * Clean, non-overlapping coordinate overrides for the zoomed Capital Area
 * (Seoul + Gyeonggi/Incheon) inset panel (`viewBox="0 0 100 76"`).
 */
const CAPITAL_INSET_POSITIONS: Record<string, { x: number; y: number }> = {
  "gg-ilsan": { x: 24, y: 16 },
  "seoul-mapo": { x: 42, y: 27 },
  "seoul-gangnam": { x: 65, y: 28 },
  "seoul-songpa": { x: 84, y: 31 },
  "seoul-seocho": { x: 54, y: 44 },
  "incheon-songdo": { x: 18, y: 47 },
  incheon: { x: 16, y: 34 },
  "gg-bundang": { x: 78, y: 50 },
  "gg-suwon": { x: 49, y: 63 },
};

function getMetricValue(item: RegionOverviewItem, mode: MapMetricMode): number {
  return mode === "divergence" ? item.divergenceScore : item.opportunityScore;
}

function getPinColors(
  item: RegionOverviewItem,
  mode: MapMetricMode,
): { fill: string; stroke: string } {
  if (mode === "divergence") {
    const s = getDivergenceStyle(item.divergenceLevel);
    return { fill: s.pinFill, stroke: s.pinStroke };
  }
  const s = getOpportunityStyle(item.opportunityGrade);
  return { fill: s.pinFill, stroke: s.pinStroke };
}

export function KoreaLocalMap({
  items,
  selectedKey,
  metricMode,
  onSelect,
}: KoreaLocalMapProps) {
  const capitalItems = items.filter(
    (item) =>
      item.macroRegion === "seoul" || item.macroRegion === "gyeonggi_incheon",
  );
  const regionalItems = items.filter(
    (item) =>
      item.macroRegion !== "seoul" && item.macroRegion !== "gyeonggi_incheon",
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
      {/* National Korea SVG Map */}
      <div className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-slate-700">전국 주요 상권 분포</span>
          <span>핀 클릭 시 우측 요약 갱신</span>
        </div>

        <svg
          viewBox="0 0 100 104"
          className="mx-auto h-auto w-full max-w-[360px] select-none"
          role="img"
          aria-label="대한민국 지역별 AI 지표 지도"
        >
          {/* Subtle grid backdrop */}
          <defs>
            <pattern
              id="korea-map-grid"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="0.3"
              />
            </pattern>
          </defs>
          <rect
            x="0"
            y="0"
            width="100"
            height="104"
            rx="4"
            fill="url(#korea-map-grid)"
          />

          {/* Stylized South Korea Mainland Silhouette */}
          <path
            d="M 33 12 L 42 10 L 53 11 L 64 10 L 70 15 L 76 23 L 82 36 L 84 48 L 83 58 L 84 66 L 78 74 L 68 77 L 58 76 L 50 81 L 41 80 L 32 82 L 22 81 L 19 72 L 25 63 L 28 54 L 22 46 L 23 36 L 27 29 L 22 24 L 26 17 Z"
            fill="#ffffff"
            stroke="#94a3b8"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />

          {/* Jeju Island Silhouette */}
          <ellipse
            cx="32"
            cy="93"
            rx="8.5"
            ry="3.6"
            fill="#ffffff"
            stroke="#94a3b8"
            strokeWidth="0.9"
          />

          {/* Ulleungdo */}
          <circle cx="91" cy="34" r="1.3" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.7" />

          {/* Capital area bounding highlight box */}
          <rect
            x="23"
            y="17"
            width="23"
            height="20"
            rx="2.5"
            fill="#eff6ff"
            fillOpacity="0.55"
            stroke="#2563eb"
            strokeWidth="0.6"
            strokeDasharray="1.8 1.2"
          />
          <text
            x="34.5"
            y="21.5"
            textAnchor="middle"
            fontSize="2.7"
            fontWeight="700"
            fill="#1e40af"
          >
            수도권 ({capitalItems.length})
          </text>
          <text
            x="34.5"
            y="25.2"
            textAnchor="middle"
            fontSize="2.2"
            fill="#3b82f6"
          >
            우측 확대 패널 →
          </text>

          {/* Non-capital regional pins */}
          {regionalItems.map((item) => {
            const isSelected = item.diagnosisKey === selectedKey;
            const value = getMetricValue(item, metricMode);
            const { fill, stroke } = getPinColors(item, metricMode);

            return (
              <g
                key={item.diagnosisKey}
                transform={`translate(${item.x}, ${item.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${item.regionName} ${item.industryName} ${
                  metricMode === "divergence" ? "AI 맹점 지수" : "공략 기회 지수"
                } ${value}점`}
                aria-pressed={isSelected}
                onClick={() => onSelect(item.diagnosisKey)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(item.diagnosisKey);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {isSelected ? (
                  <circle
                    r="5.6"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="0.9"
                    strokeDasharray="1.4 0.8"
                  />
                ) : null}
                <circle
                  r={isSelected ? 4.1 : 3.5}
                  fill={fill}
                  stroke={isSelected ? "#0f172a" : stroke}
                  strokeWidth={isSelected ? 0.9 : 0.6}
                />
                <text
                  y="1.15"
                  textAnchor="middle"
                  fontSize="2.6"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {value}
                </text>
                <rect
                  x="-7.5"
                  y="4.3"
                  width="15"
                  height="4.4"
                  rx="1.2"
                  fill={isSelected ? "#0f172a" : "#ffffff"}
                  fillOpacity={isSelected ? "0.95" : "0.92"}
                  stroke={isSelected ? "#0f172a" : "#cbd5e1"}
                  strokeWidth="0.35"
                />
                <text
                  y="7.35"
                  textAnchor="middle"
                  fontSize="2.65"
                  fontWeight="700"
                  fill={isSelected ? "#ffffff" : "#1e293b"}
                >
                  {item.shortRegionName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Seoul / Gyeonggi / Incheon Zoomed Inset Panel */}
      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3">
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-blue-900">
              서울 · 수도권 확대 지도
            </span>
            <span className="text-slate-500 tabular-nums">
              {capitalItems.length}개 상권
            </span>
          </div>

          <svg
            viewBox="0 0 100 76"
            className="h-auto w-full select-none rounded-lg border border-blue-100 bg-blue-50/35"
            role="img"
            aria-label="서울 및 수도권 확대 지도"
          >
            {/* Han River subtle curve */}
            <path
              d="M 4 32 Q 30 34 52 35 T 96 29"
              fill="none"
              stroke="#bfdbfe"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Seoul outline ring */}
            <ellipse
              cx="58"
              cy="32"
              rx="29"
              ry="17"
              fill="#ffffff"
              fillOpacity="0.6"
              stroke="#93c5fd"
              strokeWidth="0.7"
              strokeDasharray="2 1.5"
            />
            <text
              x="58"
              y="18.5"
              textAnchor="middle"
              fontSize="2.8"
              fontWeight="600"
              fill="#64748b"
            >
              서울특별시
            </text>

            {capitalItems.map((item, idx) => {
              const isSelected = item.diagnosisKey === selectedKey;
              const value = getMetricValue(item, metricMode);
              const { fill, stroke } = getPinColors(item, metricMode);
              const pos = CAPITAL_INSET_POSITIONS[item.regionSlug] ?? {
                x: 20 + ((idx * 17) % 65),
                y: 20 + Math.floor(idx / 4) * 18,
              };

              return (
                <g
                  key={item.diagnosisKey}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.regionName} ${item.industryName} ${
                    metricMode === "divergence" ? "AI 맹점 지수" : "공략 기회 지수"
                  } ${value}점`}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(item.diagnosisKey)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(item.diagnosisKey);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {isSelected ? (
                    <circle
                      r="6.6"
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth="1"
                      strokeDasharray="1.6 1"
                    />
                  ) : null}
                  <circle
                    r={isSelected ? 4.8 : 4.2}
                    fill={fill}
                    stroke={isSelected ? "#0f172a" : stroke}
                    strokeWidth={isSelected ? 1 : 0.7}
                  />
                  <text
                    y="1.3"
                    textAnchor="middle"
                    fontSize="3.1"
                    fontWeight="700"
                    fill="#ffffff"
                  >
                    {value}
                  </text>
                  <rect
                    x="-9"
                    y="5.2"
                    width="18"
                    height="5"
                    rx="1.3"
                    fill={isSelected ? "#0f172a" : "#ffffff"}
                    fillOpacity="0.96"
                    stroke={isSelected ? "#0f172a" : "#cbd5e1"}
                    strokeWidth="0.4"
                  />
                  <text
                    y="8.7"
                    textAnchor="middle"
                    fontSize="3.1"
                    fontWeight="700"
                    fill={isSelected ? "#ffffff" : "#1e293b"}
                  >
                    {item.shortRegionName}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Color Legend */}
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          {metricMode === "divergence" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">AI 맹점 지수</span>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  70+ 극심
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                  40~69 중간
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
                  0~39 합의
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">공략 기회 지수</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  S(80+)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  A(60+)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                  B(40+)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                  C(&lt;40)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
