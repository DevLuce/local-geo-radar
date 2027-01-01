"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { KoreaMacroRegion, MetaApiResponse } from "@/lib/genrank/types";

interface QuickShopCheckBarProps {
  regions: MetaApiResponse["regions"];
  availableIndustries: MetaApiResponse["availableIndustries"];
  featuredIndustries: MetaApiResponse["featuredIndustries"];
}

const MACRO_ORDER: readonly KoreaMacroRegion[] = [
  "seoul",
  "gyeonggi_incheon",
  "chungcheong",
  "gangwon",
  "yeongnam",
  "honam",
  "jeju",
];

const EXAMPLE_CANDIDATES = [
  {
    label: "강남 치과 · 강남레옹치과",
    regionSlug: "seoul-gangnam",
    industryKey: "services-health-dental",
    shop: "강남레옹치과",
  },
  {
    label: "분당 피부과",
    regionSlug: "gg-bundang",
    industryKey: "services-health-dermatology",
    shop: "",
  },
  {
    label: "부산 헬스장",
    regionSlug: "busan",
    industryKey: "services-fitness-gyms",
    shop: "",
  },
] as const;

export function QuickShopCheckBar({
  regions,
  availableIndustries,
  featuredIndustries,
}: QuickShopCheckBarProps) {
  const router = useRouter();

  const defaultRegionSlug = useMemo(() => {
    const gangnam = regions.find((r) => r.slug === "seoul-gangnam");
    return gangnam?.slug ?? regions[0]?.slug ?? "";
  }, [regions]);

  const [regionSlug, setRegionSlug] = useState(defaultRegionSlug);
  const [industryKey, setIndustryKey] = useState("services-health-dental");
  const [shopName, setShopName] = useState("");

  const industryNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const ind of availableIndustries) {
      map.set(ind.key, ind.nameKo);
    }
    return map;
  }, [availableIndustries]);

  const featuredOrder = useMemo(
    () =>
      new Map<string, number>(
        featuredIndustries.map((ind, idx) => [ind.key, idx]),
      ),
    [featuredIndustries],
  );

  const groupedRegions = useMemo(() => {
    const map = new Map<
      KoreaMacroRegion,
      { label: string; items: MetaApiResponse["regions"] }
    >();
    for (const region of regions) {
      const existing = map.get(region.macroRegion);
      if (existing) {
        existing.items.push(region);
      } else {
        map.set(region.macroRegion, {
          label: region.macroRegionLabelKo,
          items: [region],
        });
      }
    }
    return MACRO_ORDER.map((macro) => map.get(macro)).filter(
      (g): g is NonNullable<typeof g> => Boolean(g && g.items.length > 0),
    );
  }, [regions]);

  const selectedRegion = useMemo(
    () => regions.find((r) => r.slug === regionSlug) ?? regions[0] ?? null,
    [regions, regionSlug],
  );

  const industriesForRegion = useMemo(() => {
    const leaves = selectedRegion?.availableLeaves ?? [];
    return [...leaves]
      .sort((a, b) => {
        const oa = featuredOrder.get(a) ?? 999;
        const ob = featuredOrder.get(b) ?? 999;
        if (oa !== ob) return oa - ob;
        const na = industryNameByKey.get(a) ?? a;
        const nb = industryNameByKey.get(b) ?? b;
        return na.localeCompare(nb, "ko");
      })
      .map((key) => ({
        key,
        nameKo: industryNameByKey.get(key) ?? key,
      }));
  }, [selectedRegion, featuredOrder, industryNameByKey]);

  const effectiveIndustryKey = useMemo(() => {
    if (industriesForRegion.some((i) => i.key === industryKey)) {
      return industryKey;
    }
    return industriesForRegion[0]?.key ?? "";
  }, [industriesForRegion, industryKey]);

  const validExamples = useMemo(() => {
    const regionMap = new Map(regions.map((r) => [r.slug, r]));
    return EXAMPLE_CANDIDATES.filter((ex) => {
      const rec = regionMap.get(ex.regionSlug);
      return rec?.availableLeaves.includes(ex.industryKey) ?? false;
    }).map((ex) => {
      const key = `${ex.industryKey}--${ex.regionSlug}`;
      const href = ex.shop
        ? `/diagnose/${encodeURIComponent(key)}?shop=${encodeURIComponent(ex.shop)}`
        : `/diagnose/${encodeURIComponent(key)}`;
      return { ...ex, href };
    });
  }, [regions]);

  const handleRegionChange = (nextSlug: string) => {
    setRegionSlug(nextSlug);
    const nextRegion = regions.find((r) => r.slug === nextSlug);
    if (nextRegion && !nextRegion.availableLeaves.includes(industryKey)) {
      const sorted = [...nextRegion.availableLeaves].sort(
        (a, b) =>
          (featuredOrder.get(a) ?? 999) - (featuredOrder.get(b) ?? 999) ||
          (industryNameByKey.get(a) ?? a).localeCompare(
            industryNameByKey.get(b) ?? b,
            "ko",
          ),
      );
      setIndustryKey(sorted[0] ?? "");
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRegion || !effectiveIndustryKey) return;
    const diagnosisKey = `${effectiveIndustryKey}--${selectedRegion.slug}`;
    const trimmedShop = shopName.trim();
    const targetUrl = trimmedShop
      ? `/diagnose/${encodeURIComponent(diagnosisKey)}?shop=${encodeURIComponent(trimmedShop)}`
      : `/diagnose/${encodeURIComponent(diagnosisKey)}`;
    router.push(targetUrl);
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        aria-label="3초 내 가게 AI 추천 진단"
        className="rounded-xl border border-[#D8D3C8] bg-white p-3.5 shadow-[0_12px_30px_-24px_rgba(20,22,26,0.35)] sm:p-4"
      >
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.25fr)_auto] md:items-end">
          <div className="min-w-0">
            <label
              htmlFor="quick-region-select"
              className="mb-1 block text-xs font-semibold text-[#4A505A]"
            >
              동네 선택 ({regions.length}개 지역)
            </label>
            <select
              id="quick-region-select"
              value={selectedRegion?.slug ?? ""}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 text-sm font-medium text-[#14161A] transition-colors focus:border-[#14161A] focus:bg-white focus:outline-none"
            >
              {groupedRegions.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((region) => (
                    <option key={region.slug} value={region.slug}>
                      {region.nameKo}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="quick-industry-select"
              className="mb-1 block text-xs font-semibold text-[#4A505A]"
            >
              업종 선택 ({industriesForRegion.length}개 지원)
            </label>
            <select
              id="quick-industry-select"
              value={effectiveIndustryKey}
              onChange={(e) => setIndustryKey(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 text-sm font-medium text-[#14161A] transition-colors focus:border-[#14161A] focus:bg-white focus:outline-none"
            >
              {industriesForRegion.map((ind) => (
                <option key={ind.key} value={ind.key}>
                  {ind.nameKo}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="quick-shop-input"
              className="mb-1 block text-xs font-semibold text-[#4A505A]"
            >
              우리 가게 이름{" "}
              <span className="font-normal text-[#6C727E]">(선택)</span>
            </label>
            <input
              id="quick-shop-input"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="예: 강남레옹치과 · 비워둬도 확인 가능"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-[#D8D3C8] bg-[#F7F5F0] px-3 text-sm text-[#14161A] placeholder:text-[#6C727E] transition-colors focus:border-[#14161A] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedRegion || !effectiveIndustryKey}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#14161A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2B3038] disabled:opacity-50"
          >
            <span>AI 추천 확인하기</span>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path
                d="M3.5 8h9m0 0-3.25-3.25M12.5 8l-3.25 3.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </form>

      {validExamples.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#6C727E]">바로 체험하기</span>
          {validExamples.map((ex) => (
            <Link
              key={ex.label}
              href={ex.href}
              prefetch={false}
              className="rounded-full border border-[#DCD7CD] bg-white px-3 py-1 font-medium text-[#343A44] transition-colors hover:border-[#14161A] hover:text-[#14161A]"
            >
              {ex.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
