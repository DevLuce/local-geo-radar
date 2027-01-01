"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { MetaApiResponse } from "@/lib/genrank/types";

interface RegionIndustrySearchProps {
  regions: MetaApiResponse["regions"];
  availableIndustries: MetaApiResponse["availableIndustries"];
  featuredIndustryKeys: string[];
}

interface SearchCandidate {
  diagnosisKey: string;
  regionName: string;
  shortRegionName: string;
  industryName: string;
  industryKey: string;
  regionSlug: string;
  score: number;
}

export function RegionIndustrySearch({
  regions,
  availableIndustries,
  featuredIndustryKeys,
}: RegionIndustrySearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const industryNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ind of availableIndustries) {
      map.set(ind.key, ind.nameKo);
    }
    return map;
  }, [availableIndustries]);

  const featuredSet = useMemo(
    () => new Set(featuredIndustryKeys),
    [featuredIndustryKeys],
  );

  const suggestions = useMemo<SearchCandidate[]>(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length === 0) {
      return [];
    }

    const tokens = trimmed.split(/\s+/).filter(Boolean);
    const results: SearchCandidate[] = [];

    for (const region of regions) {
      const regionSearch =
        `${region.nameKo} ${region.shortNameKo} ${region.slug} ${region.macroRegionLabelKo}`.toLowerCase();
      const matchedRegionTokens = tokens.filter((t) => regionSearch.includes(t));

      for (const leafKey of region.availableLeaves) {
        const industryName = industryNameByKey.get(leafKey) ?? leafKey;
        const industrySearch = `${industryName} ${leafKey}`.toLowerCase();

        const allMatched = tokens.every(
          (t) => regionSearch.includes(t) || industrySearch.includes(t),
        );
        if (!allMatched) continue;

        const matchedIndustryTokens = tokens.filter((t) =>
          industrySearch.includes(t),
        );

        let score = 0;
        if (matchedRegionTokens.length > 0 && matchedIndustryTokens.length > 0) {
          score += 100;
        }
        if (region.shortNameKo.toLowerCase() === tokens[0]) {
          score += 40;
        }
        if (industryName.toLowerCase() === tokens[tokens.length - 1]) {
          score += 40;
        }
        if (featuredSet.has(leafKey)) {
          score += 20;
        }
        if (region.isFeatured) {
          score += 10;
        }

        results.push({
          diagnosisKey: `${leafKey}--${region.slug}`,
          regionName: region.nameKo,
          shortRegionName: region.shortNameKo,
          industryName,
          industryKey: leafKey,
          regionSlug: region.slug,
          score,
        });
      }
    }

    return results
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.regionName.localeCompare(b.regionName, "ko") ||
          a.industryName.localeCompare(b.industryName, "ko"),
      )
      .slice(0, 8);
  }, [query, regions, industryNameByKey, featuredSet]);

  const navigateTo = (diagnosisKey: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/diagnose/${encodeURIComponent(diagnosisKey)}`);
  };

  return (
    <div className="relative w-full">
      <label htmlFor="region-industry-search" className="sr-only">
        동네와 업종 검색
      </label>
      <div className="relative">
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C727E]"
          aria-hidden="true"
        >
          <circle cx="8.75" cy="8.75" r="5.5" />
          <path d="m13 13 3.5 3.5" strokeLinecap="round" />
        </svg>
        <input
          id="region-industry-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setTimeout(() => setOpen(false), 160);
          }}
          onKeyDown={(e) => {
            if (!open || suggestions.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % suggestions.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex(
                (prev) => (prev - 1 + suggestions.length) % suggestions.length,
              );
            } else if (e.key === "Enter") {
              e.preventDefault();
              const chosen = suggestions[activeIndex];
              if (chosen) {
                navigateTo(chosen.diagnosisKey);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="동네와 업종 검색 (예: 강남 치과, 분당 피부과)"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls="region-industry-search-listbox"
          aria-autocomplete="list"
          className="w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] py-2 pl-9 pr-3 text-sm text-[#14161A] placeholder:text-[#6C727E] transition-colors focus:border-[#14161A] focus:bg-white focus:outline-none"
        />
      </div>

      {open && query.trim().length > 0 ? (
        <ul
          id="region-industry-search-listbox"
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-[#D8D3C8] bg-white py-1 shadow-[0_10px_28px_-10px_rgba(20,22,26,0.18)]"
        >
          {suggestions.length === 0 ? (
            <li className="px-3.5 py-3 text-xs leading-relaxed text-[#6C727E]">
              찾는 지역이나 업종이 없어요. &ldquo;강남 치과&rdquo;처럼 동네와
              업종을 띄어 써서 다시 검색해 보세요. (75개 지역 · 91개 업종 지원)
            </li>
          ) : (
            suggestions.map((item, idx) => (
              <li
                key={item.diagnosisKey}
                role="option"
                aria-selected={idx === activeIndex}
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigateTo(item.diagnosisKey);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition-colors ${
                    idx === activeIndex
                      ? "bg-[#14161A] text-white"
                      : "text-[#14161A] hover:bg-[#F7F5F0]"
                  }`}
                >
                  <span className="font-medium">
                    {item.regionName}{" "}
                    <span
                      className={
                        idx === activeIndex ? "text-[#9CA3AF]" : "text-[#A39E93]"
                      }
                    >
                      ·
                    </span>{" "}
                    {item.industryName}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      idx === activeIndex ? "text-[#D1D5DB]" : "text-[#6C727E]"
                    }`}
                  >
                    진단 보기
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
