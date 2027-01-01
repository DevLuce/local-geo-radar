import { describe, expect, it } from "vitest";
import {
  CAPITAL_SURROUNDING_PATHS,
  KOREA_PROVINCE_PATHS,
  SEOUL_DISTRICT_PATHS,
  projectCapital,
  projectNational,
} from "@/lib/geo/korea-map-paths";
import {
  FEATURED_INDUSTRIES,
  FEATURED_OVERVIEW_REGION_SLUGS,
  KOREA_REGIONS,
  getKoreaRegionBySlug,
  selectRepresentativeRegions,
} from "@/lib/geo/korea-regions";

describe("Korea regions WGS84 cartography metadata", () => {
  it("embeds all 17 provinces and 25 Seoul districts from KOSTAT boundaries", () => {
    expect(KOREA_PROVINCE_PATHS).toHaveLength(17);
    expect(SEOUL_DISTRICT_PATHS).toHaveLength(25);
    expect(CAPITAL_SURROUNDING_PATHS.length).toBeGreaterThan(20);
  });

  it("maps all 75 active Korean local-index regions with unique slugs, IDs, valid WGS84 coordinates, and normalized 0..100 coordinates", () => {
    expect(KOREA_REGIONS).toHaveLength(75);

    const slugs = new Set<string>();
    const ids = new Set<string>();

    for (const region of KOREA_REGIONS) {
      expect(slugs.has(region.slug)).toBe(false);
      expect(ids.has(region.id)).toBe(false);
      slugs.add(region.slug);
      ids.add(region.id);

      // Valid South Korea WGS84 bounding box
      expect(region.lat).toBeGreaterThanOrEqual(33.1);
      expect(region.lat).toBeLessThanOrEqual(38.5);
      expect(region.lng).toBeGreaterThanOrEqual(126.0);
      expect(region.lng).toBeLessThanOrEqual(129.6);

      expect(region.x).toBeGreaterThanOrEqual(0);
      expect(region.x).toBeLessThanOrEqual(100);
      expect(region.y).toBeGreaterThanOrEqual(0);
      expect(region.y).toBeLessThanOrEqual(100);
      expect(region.nameKo.length).toBeGreaterThan(0);
      expect(region.shortNameKo.length).toBeGreaterThan(0);
      expect(region.provinceCode.length).toBe(2);
    }
  });

  it("projects geographic coordinates monotonically in both national and capital projections", () => {
    const gangnam = getKoreaRegionBySlug("seoul-gangnam");
    const busan = getKoreaRegionBySlug("busan");
    const mapo = getKoreaRegionBySlug("seoul-mapo");
    const songpa = getKoreaRegionBySlug("seoul-songpa");
    expect(gangnam && busan && mapo && songpa).toBeTruthy();

    // Busan is south-east of Seoul Gangnam
    const pGangnamNat = projectNational(gangnam!.lng, gangnam!.lat);
    const pBusanNat = projectNational(busan!.lng, busan!.lat);
    expect(pBusanNat.x).toBeGreaterThan(pGangnamNat.x);
    expect(pBusanNat.y).toBeGreaterThan(pGangnamNat.y);

    // Mapo is north-west of Gangnam; Songpa is east of Gangnam
    const pMapoCap = projectCapital(mapo!.lng, mapo!.lat);
    const pGangnamCap = projectCapital(gangnam!.lng, gangnam!.lat);
    const pSongpaCap = projectCapital(songpa!.lng, songpa!.lat);
    expect(pMapoCap.x).toBeLessThan(pGangnamCap.x);
    expect(pMapoCap.y).toBeLessThan(pGangnamCap.y);
    expect(pSongpaCap.x).toBeGreaterThan(pGangnamCap.x);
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
