import { describe, expect, it } from "vitest";
import {
  aggregateCitations,
  classifyCitationDomain,
  normalizeDomain,
} from "@/lib/analytics/citations";

describe("citation domain classification and aggregation", () => {
  it("normalizes domains and full URLs consistently", () => {
    expect(normalizeDomain("https://www.Blog.Naver.com/sample/123?a=1")).toBe(
      "blog.naver.com",
    );
    expect(normalizeDomain("m.place.naver.com/hospital/12345")).toBe(
      "m.place.naver.com",
    );
    expect(normalizeDomain("WWW.YOUTUBE.COM")).toBe("youtube.com");
    expect(normalizeDomain("   ")).toBe("");
  });

  it("classifies all specified Korean local/brand channels accurately", () => {
    expect(classifyCitationDomain("blog.naver.com")).toBe("naver_blog");
    expect(classifyCitationDomain("https://m.blog.naver.com/dentist/1")).toBe(
      "naver_blog",
    );
    expect(classifyCitationDomain("map.naver.com")).toBe("naver_place");
    expect(classifyCitationDomain("place.naver.com")).toBe("naver_place");
    expect(classifyCitationDomain("m.place.naver.com")).toBe("naver_place");
    expect(classifyCitationDomain("cafe.naver.com")).toBe("naver_cafe");
    expect(classifyCitationDomain("daangn.com")).toBe("daangn");
    expect(classifyCitationDomain("www.daangn.com/kr/local-profile")).toBe("daangn");
    expect(classifyCitationDomain("youtube.com")).toBe("youtube");
    expect(classifyCitationDomain("https://youtu.be/abc123")).toBe("youtube");
    expect(classifyCitationDomain("myblog.tistory.com")).toBe("external_blog");
    expect(classifyCitationDomain("brunch.co.kr")).toBe("external_blog");
    expect(classifyCitationDomain("modoodoc.com")).toBe("vertical_media");
    expect(classifyCitationDomain("www.gangnamunni.com")).toBe("vertical_media");
    expect(classifyCitationDomain("app.catchtable.co.kr")).toBe("vertical_media");
    expect(classifyCitationDomain("healthchosun.com")).toBe("vertical_media");
    expect(classifyCitationDomain("unknown-news.example.com", "media")).toBe(
      "vertical_media",
    );
    expect(classifyCitationDomain("gangnam-smile-dental.co.kr")).toBe(
      "official_other",
    );
  });

  it("aggregates counts, shares, and top domains per channel", () => {
    const result = aggregateCitations([
      { domain: "blog.naver.com", count: 40 },
      { domain: "m.blog.naver.com", count: 10 },
      { domain: "place.naver.com", count: 20 },
      { domain: "modoodoc.com", count: 15 },
      { domain: "gangnam-dental.co.kr", count: 15 },
      { domain: "invalid.example.com", count: 0 },
    ]);

    expect(result.totalCount).toBe(100);
    expect(result.shareByChannel.naver_blog).toBe(50);
    expect(result.shareByChannel.naver_place).toBe(20);
    expect(result.shareByChannel.vertical_media).toBe(15);
    expect(result.shareByChannel.official_other).toBe(15);
    expect(result.shareByChannel.youtube).toBe(0);

    expect(result.topChannels[0]?.channel).toBe("naver_blog");
    expect(result.topChannels[0]?.topDomains).toEqual([
      { domain: "blog.naver.com", count: 40 },
      { domain: "m.blog.naver.com", count: 10 },
    ]);
  });

  it("handles empty citation lists cleanly", () => {
    const result = aggregateCitations([]);
    expect(result.totalCount).toBe(0);
    expect(result.topChannels).toEqual([]);
    expect(result.shareByChannel.naver_blog).toBe(0);
  });
});
