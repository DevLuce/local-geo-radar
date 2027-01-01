"use client";

import {
  getGraduatedDivergencePin,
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
 * Calibrated non-overlapping pin coordinates for the zoomed Capital Area
 * cartographic inset (`viewBox="0 0 116 92"`).
 */
const CAPITAL_INSET_POSITIONS: Record<string, { x: number; y: number }> = {
  "gg-ilsan": { x: 25, y: 17 },
  "seoul-mapo": { x: 46, y: 31 },
  "seoul-gangnam": { x: 74, y: 33 },
  "seoul-songpa": { x: 96, y: 36 },
  "seoul-seocho": { x: 56, y: 52 },
  incheon: { x: 17, y: 37 },
  "incheon-songdo": { x: 20, y: 55 },
  "gg-bundang": { x: 86, y: 60 },
  "gg-suwon": { x: 52, y: 76 },
};

/**
 * Calibrated national pin coordinates matched to the refined South Korea
 * peninsula silhouette (`viewBox="0 0 100 112"`).
 */
const NATIONAL_PIN_POSITIONS: Record<string, { x: number; y: number }> = {
  chuncheon: { x: 58, y: 21 },
  cheongju: { x: 54, y: 42 },
  daejeon: { x: 40, y: 55 },
  daegu: { x: 69, y: 60 },
  gwangju: { x: 32, y: 73 },
  busan: { x: 78, y: 74 },
  jeju: { x: 34, y: 100 },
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
    radiusDelta: item.opportunityGrade === "S" ? 0.5 : 0,
  };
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
    <div className="space-y-3">
      <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1.02fr)]">
        {/* National South Korea Cartographic SVG */}
        <div className="flex flex-col rounded-xl border border-[#E4E0D8] bg-[#F7F5F0]/80 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#14161A]">
              전국 주요 상권 분포
            </span>
            <span className="text-[#6C727E]">핀 클릭 시 요약표 갱신</span>
          </div>

          <svg
            viewBox="0 0 100 112"
            className="mx-auto my-auto h-auto w-full max-w-[330px] select-none"
            role="img"
            aria-label="대한민국 지역별 AI 지표 지도"
          >
            {/* South Korea Mainland Coastline Silhouette */}
            <path
              d="M 28 19 C 31 14, 37 12, 43 11 C 49 10, 56 10, 62 9 C 66 9, 69 12, 72 17 C 75 23, 79 30, 82 38 C 84 44, 86 50, 87 56 C 88 58, 86 60, 84 62 C 85 65, 84 69, 82 73 C 79 77, 75 79, 70 80 C 66 80, 63 83, 59 83 C 54 83, 50 85, 45 86 C 40 87, 35 88, 30 89 C 26 90, 23 87, 22 83 C 21 79, 23 75, 25 71 C 26 67, 24 64, 26 60 C 28 57, 27 52, 24 49 C 21 47, 19 44, 21 41 C 23 39, 26 40, 27 37 C 27 34, 24 31, 24 27 C 24 24, 26 22, 28 19 Z"
              fill="#FFFFFF"
              stroke="#B9B2A5"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />

            {/* Subtle Cartographic Macro-Region Hairline Dividers */}
            <g stroke="#E6E1D8" strokeWidth="0.55" fill="none">
              {/* Capital / Gangwon */}
              <path d="M 46 11 C 47 18, 49 26, 48 35" />
              {/* Capital / Chungcheong */}
              <path d="M 24 36 C 33 37, 41 36, 48 35" />
              {/* Gangwon / Yeongnam & Chungcheong */}
              <path d="M 48 35 C 58 35, 69 36, 81 36" />
              {/* Chungcheong / Honam */}
              <path d="M 25 58 C 34 59, 43 59, 50 61" />
              {/* Chungcheong+Honam / Yeongnam */}
              <path d="M 54 35 C 53 48, 52 62, 52 84" />
            </g>

            {/* Jeju Island Silhouette (realistic elongated volcanic shape) */}
            <path
              d="M 24 102 C 26 98.5, 32 97.5, 38 98 C 42 98.5, 45 100.5, 43 103 C 40 105.5, 33 106, 27 105 C 24.5 104.5, 23 103.5, 24 102 Z"
              fill="#FFFFFF"
              stroke="#B9B2A5"
              strokeWidth="0.9"
            />

            {/* Ulleungdo & Dokdo */}
            <path
              d="M 90.5 34.5 L 92.2 33.8 L 93.2 35.1 L 91.6 36.2 Z"
              fill="#FFFFFF"
              stroke="#B9B2A5"
              strokeWidth="0.7"
            />
            <circle cx="96.5" cy="36.6" r="0.65" fill="#B9B2A5" />

            {/* Capital Area Zoom Frame */}
            <rect
              x="23.5"
              y="16.5"
              width="23.5"
              height="20.5"
              rx="2.5"
              fill="#244A70"
              fillOpacity="0.06"
              stroke="#244A70"
              strokeWidth="0.7"
              strokeDasharray="2 1.3"
            />
            <text
              x="35.2"
              y="25.5"
              textAnchor="middle"
              fontSize="2.75"
              fontWeight="700"
              fill="#244A70"
            >
              수도권 ({capitalItems.length})
            </text>
            <text
              x="35.2"
              y="29.6"
              textAnchor="middle"
              fontSize="2.15"
              fontWeight="500"
              fill="#4A505A"
            >
              확대 지도
            </text>

            {/* Non-capital Regional Pins */}
            {regionalItems.map((item) => {
              const isSelected = item.diagnosisKey === selectedKey;
              const value = getMetricValue(item, metricMode);
              const { fill, stroke, radiusDelta } = getPinStyle(item, metricMode);
              const pos = NATIONAL_PIN_POSITIONS[item.regionSlug] ?? {
                x: item.x,
                y: item.y,
              };
              const isJeju = item.regionSlug === "jeju";
              const r = (isSelected ? 4.3 : 3.6) + radiusDelta;

              return (
                <g
                  key={item.diagnosisKey}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.regionName} ${item.industryName} ${
                    metricMode === "divergence"
                      ? "AI 맹점 지수"
                      : "공략 기회 지수"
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
                      r={r + 2}
                      fill="none"
                      stroke="#14161A"
                      strokeWidth="1"
                    />
                  ) : null}
                  <circle
                    r={r}
                    fill={fill}
                    stroke={isSelected ? "#FFFFFF" : stroke}
                    strokeWidth={isSelected ? 1.1 : 0.6}
                  />
                  <text
                    y="1.1"
                    textAnchor="middle"
                    fontSize="2.65"
                    fontWeight="700"
                    fill="#FFFFFF"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {value}
                  </text>
                  <g transform={isJeju ? "translate(12, -1.5)" : "translate(0, 0)"}>
                    <rect
                      x={isJeju ? "-5.5" : "-7.2"}
                      y={isJeju ? "-2.2" : String(r + 1.1)}
                      width={isJeju ? "11" : "14.4"}
                      height="4.4"
                      rx="1.2"
                      fill={isSelected ? "#14161A" : "#FFFFFF"}
                      stroke={isSelected ? "#14161A" : "#D8D3C8"}
                      strokeWidth="0.4"
                    />
                    <text
                      x="0"
                      y={isJeju ? "0.95" : String(r + 4.15)}
                      textAnchor="middle"
                      fontSize="2.6"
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

        {/* Seoul / Gyeonggi / Incheon Cartographic Inset */}
        <div className="flex flex-col rounded-xl border border-[#E4E0D8] bg-[#F7F5F0]/80 p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#14161A]">
              서울 · 수도권 확대 지도
            </span>
            <span className="font-data text-[#6C727E]">
              {capitalItems.length}개 상권
            </span>
          </div>

          <svg
            viewBox="0 0 116 92"
            className="my-auto h-auto w-full select-none rounded-lg border border-[#E4E0D8] bg-[#FFFFFF]"
            role="img"
            aria-label="서울 및 수도권 확대 지도"
          >
            {/* Subtle Gyeonggi / Incheon Land Backdrop */}
            <path
              d="M 10 10 C 24 6, 48 5, 76 8 C 94 10, 108 18, 110 38 C 112 58, 104 78, 84 86 C 62 90, 34 86, 18 72 C 8 62, 6 42, 8 24 Z"
              fill="#F7F5F0"
              stroke="#E4E0D8"
              strokeWidth="0.8"
            />

            {/* Stylized Seoul Administrative Boundary Silhouette */}
            <path
              d="M 38 24 C 45 18, 57 14, 70 16 C 83 18, 95 22, 102 30 C 106 37, 104 46, 94 50 C 83 54, 70 57, 56 56 C 43 55, 34 48, 32 39 C 31 33, 33 28, 38 24 Z"
              fill="#FFFFFF"
              stroke="#B9B2A5"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />

            {/* Han River Ribbon flowing East -> West through Seoul */}
            <path
              d="M 110 34 C 96 36, 86 41, 74 41 C 61 41, 51 37, 38 35 C 27 33, 18 29, 8 24"
              fill="none"
              stroke="#D5E3EE"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Quiet Geographic Watermark Labels */}
            <text
              x="67"
              y="22"
              textAnchor="middle"
              fontSize="3"
              fontWeight="600"
              fill="#8B857B"
            >
              서울특별시
            </text>
            <text
              x="16"
              y="68"
              textAnchor="middle"
              fontSize="2.7"
              fontWeight="500"
              fill="#9A948A"
            >
              인천
            </text>
            <text
              x="92"
              y="79"
              textAnchor="middle"
              fontSize="2.7"
              fontWeight="500"
              fill="#9A948A"
            >
              경기도
            </text>

            {/* Capital Area Pins */}
            {capitalItems.map((item, idx) => {
              const isSelected = item.diagnosisKey === selectedKey;
              const value = getMetricValue(item, metricMode);
              const { fill, stroke, radiusDelta } = getPinStyle(item, metricMode);
              const pos = CAPITAL_INSET_POSITIONS[item.regionSlug] ?? {
                x: 24 + ((idx * 19) % 72),
                y: 22 + Math.floor(idx / 4) * 24,
              };
              const r = (isSelected ? 5.2 : 4.5) + radiusDelta;

              return (
                <g
                  key={item.diagnosisKey}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.regionName} ${item.industryName} ${
                    metricMode === "divergence"
                      ? "AI 맹점 지수"
                      : "공략 기회 지수"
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
                      r={r + 2.2}
                      fill="none"
                      stroke="#14161A"
                      strokeWidth="1.15"
                    />
                  ) : null}
                  <circle
                    r={r}
                    fill={fill}
                    stroke={isSelected ? "#FFFFFF" : stroke}
                    strokeWidth={isSelected ? 1.2 : 0.7}
                  />
                  <text
                    y="1.35"
                    textAnchor="middle"
                    fontSize="3.2"
                    fontWeight="700"
                    fill="#FFFFFF"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {value}
                  </text>
                  <rect
                    x="-9"
                    y={String(r + 1.3)}
                    width="18"
                    height="5.2"
                    rx="1.3"
                    fill={isSelected ? "#14161A" : "#FFFFFF"}
                    stroke={isSelected ? "#14161A" : "#D8D3C8"}
                    strokeWidth="0.45"
                  />
                  <text
                    y={String(r + 4.9)}
                    textAnchor="middle"
                    fontSize="3.1"
                    fontWeight="700"
                    fill={isSelected ? "#FFFFFF" : "#14161A"}
                  >
                    {item.shortRegionName}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Unified Compact Graduated Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E0D8] bg-[#F7F5F0] px-3.5 py-2 text-[11px] text-[#4A505A]">
        {metricMode === "divergence" ? (
          <>
            <span className="font-semibold text-[#14161A]">
              AI 맹점 지수 단계 (높을수록 해외·네이버 추천 괴리 심화)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#8F1D18]" />
                95+ 최극심
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C4342D]" />
                82~94 극심
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#DC6346]" />
                70~81 높음
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C77B18]" />
                40~69 중간
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0F6E66]" />
                0~39 합의
              </span>
            </div>
          </>
        ) : (
          <>
            <span className="font-semibold text-[#14161A]">
              공략 기회 등급 (선두 경합·모델 분산·비독점 종합)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-data">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0F6E66]" />
                S (80+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#244A70]" />
                A (60~79)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C77B18]" />
                B (40~59)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6C727E]" />
                C (&lt;40)
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
