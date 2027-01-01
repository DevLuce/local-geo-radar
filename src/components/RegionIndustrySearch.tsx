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
      const regionSearch = `${region.nameKo} ${region.shortNameKo} ${region.slug} ${region.macroRegionLabelKo}`.toLowerCase();

      // Quick region match check when 1 token or multiple tokens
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
        지역 및 업종 통합 검색
      </label>
      <div className="relative">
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
            // Allow option click before closing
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
          placeholder="지역·업종 검색 (예: 강남 치과, 분당 피부과, 부산 헬스장)"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls="region-industry-search-listbox"
          aria-autocomplete="list"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        />
        <span
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
          aria-hidden="true"
        >
          검색
        </span>
      </div>

      {open && query.trim().length > 0 ? (
        <ul
          id="region-industry-search-listbox"
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {suggestions.length === 0 ? (
            <li className="px-3.5 py-3 text-xs text-slate-500">
              일치하는 측정 상권(75개 지역 × 91개 업종)이 없습니다. 지역명과 업종명을
              띄어 써서 검색해 보세요.
            </li>
          ) : (
            suggestions.map((item, idx) => (
              <li key={item.diagnosisKey} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    navigateTo(item.diagnosisKey);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition-colors ${
                    idx === activeIndex
                      ? "bg-slate-900 text-white"
                      : "text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span className="font-medium">
                    {item.regionName}{" "}
                    <span
                      className={
                        idx === activeIndex ? "text-slate-300" : "text-slate-400"
                      }
                    >
                      ·
                    </span>{" "}
                    {item.industryName}
                  </span>
                  <span
                    className={`text-xs ${
                      idx === activeIndex ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    상세 진단 →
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
