import { describe, expect, it } from "vitest";
import {
  FEATURED_INDUSTRIES,
  FEATURED_OVERVIEW_REGION_SLUGS,
  KOREA_REGIONS,
  getKoreaRegionBySlug,
  selectRepresentativeRegions,
} from "@/lib/geo/korea-regions";

describe("Korea regions SVG map metadata", () => {
  it("maps all 75 active Korean local-index regions with unique slugs, IDs, and valid 0..100 coordinates", () => {
    expect(KOREA_REGIONS).toHaveLength(75);

    const slugs = new Set<string>();
    const ids = new Set<string>();

    for (const region of KOREA_REGIONS) {
      expect(slugs.has(region.slug)).toBe(false);
      expect(ids.has(region.id)).toBe(false);
      slugs.add(region.slug);
      ids.add(region.id);

      expect(region.x).toBeGreaterThanOrEqual(0);
      expect(region.x).toBeLessThanOrEqual(100);
      expect(region.y).toBeGreaterThanOrEqual(0);
      expect(region.y).toBeLessThanOrEqual(100);
      expect(region.nameKo.length).toBeGreaterThan(0);
      expect(region.shortNameKo.length).toBeGreaterThan(0);
    }
  });

  it("ensures every featured overview region slug exists in KOREA_REGIONS", () => {
    expect(FEATURED_OVERVIEW_REGION_SLUGS).toHaveLength(15);
    for (const slug of FEATURED_OVERVIEW_REGION_SLUGS) {
      const region = getKoreaRegionBySlug(slug);
      expect(region).not.toBeNull();
      expect(region?.isFeatured).toBe(true);
    }
    expect(FEATURED_INDUSTRIES.length).toBeGreaterThanOrEqual(5);
  });

  it("selectRepresentativeRegions strictly intersects with live available slugs and respects limit", () => {
    const partialAvailable = ["seoul-gangnam", "busan", "jeju", "pohang", "wonju"];
    expect(selectRepresentativeRegions(partialAvailable, 3)).toEqual([
      "seoul-gangnam",
      "busan",
      "jeju",
    ]);
    expect(selectRepresentativeRegions(partialAvailable, 10)).toEqual([
      "seoul-gangnam",
      "busan",
      "jeju",
      "wonju",
      "pohang",
    ]);
  });
});
