import type {
  CitationAggregation,
  CitationChannel,
  CitationChannelSummary,
  CitationEntry,
} from "@/lib/genrank/types";

export const ALL_CITATION_CHANNELS: readonly CitationChannel[] = [
  "naver_blog",
  "naver_place",
  "naver_cafe",
  "daangn",
  "youtube",
  "external_blog",
  "vertical_media",
  "official_other",
] as const;

export const CITATION_CHANNEL_LABELS: Record<CitationChannel, string> = {
  naver_blog: "네이버 블로그",
  naver_place: "네이버 플레이스·지도",
  naver_cafe: "네이버 카페",
  daangn: "당근",
  youtube: "유튜브",
  external_blog: "티스토리·브런치",
  vertical_media: "언론·전문 플랫폼",
  official_other: "공식 홈페이지·기타",
};

const EXTERNAL_BLOG_SUFFIXES = [
  "tistory.com",
  "brunch.co.kr",
  "velog.io",
  "medium.com",
];

const VERTICAL_AND_MEDIA_SUFFIXES = [
  // Medical / Beauty / Local vertical platforms
  "modoodoc.com",
  "gangnamunni.com",
  "catchtable.co.kr",
  "babitalk.com",
  "goodoc.co.kr",
  "yeoshin.co.kr",
  "hidoc.co.kr",
  "diningcode.com",
  "mangoplate.com",
  "siksinhot.com",
  "soomgo.com",
  "kmong.com",
  "zigbang.com",
  "dabangapp.com",
  "yanolja.com",
  "goodchoice.kr",
  "tripadvisor.co.kr",
  "tripadvisor.com",
  "tabling.co.kr",
  "kakaomap.com",
  // Major Korean news / health media
  "news.naver.com",
  "chosun.com",
  "healthchosun.com",
  "joongang.co.kr",
  "donga.com",
  "hankyung.com",
  "mk.co.kr",
  "hani.co.kr",
  "khan.co.kr",
  "yna.co.kr",
  "ytn.co.kr",
  "sbs.co.kr",
  "kbs.co.kr",
  "imbc.com",
  "jtbc.co.kr",
  "sedaily.com",
  "mt.co.kr",
  "edaily.co.kr",
  "etnews.com",
  "zdnet.co.kr",
  "newsis.com",
  "news1.kr",
  "kormedi.com",
  "moneytoday.co.kr",
];

function matchesHostSuffix(host: string, suffix: string): boolean {
  return host === suffix || host.endsWith(`.${suffix}`);
}

export function normalizeDomain(domainOrUrl: string): string {
  const trimmed = domainOrUrl.trim().toLowerCase();
  if (!trimmed) return "";

  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withScheme);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    const stripped = trimmed
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
      .split(/[/?#]/)[0]
      ?.split(":")[0]
      ?.replace(/^www\./, "");
    return stripped ?? "";
  }
}

export function classifyCitationDomain(
  domainOrUrl: string,
  apiType?: string,
): CitationChannel {
  const host = normalizeDomain(domainOrUrl);
  if (!host) {
    return "official_other";
  }

  // Naver-specific channels (most specific host rules first)
  if (
    matchesHostSuffix(host, "blog.naver.com") ||
    matchesHostSuffix(host, "post.naver.com")
  ) {
    return "naver_blog";
  }

  if (
    matchesHostSuffix(host, "map.naver.com") ||
    matchesHostSuffix(host, "place.naver.com") ||
    matchesHostSuffix(host, "smartplace.naver.com") ||
    matchesHostSuffix(host, "booking.naver.com")
  ) {
    return "naver_place";
  }

  if (matchesHostSuffix(host, "cafe.naver.com")) {
    return "naver_cafe";
  }

  // Daangn (local community)
  if (
    matchesHostSuffix(host, "daangn.com") ||
    matchesHostSuffix(host, "karrotmarket.com")
  ) {
    return "daangn";
  }

  // YouTube
  if (
    matchesHostSuffix(host, "youtube.com") ||
    matchesHostSuffix(host, "youtu.be")
  ) {
    return "youtube";
  }

  // External blogs
  for (const suffix of EXTERNAL_BLOG_SUFFIXES) {
    if (matchesHostSuffix(host, suffix)) {
      return "external_blog";
    }
  }

  // Vertical platforms & news media
  for (const suffix of VERTICAL_AND_MEDIA_SUFFIXES) {
    if (matchesHostSuffix(host, suffix)) {
      return "vertical_media";
    }
  }

  if (apiType === "media") {
    return "vertical_media";
  }

  return "official_other";
}

export function aggregateCitations(
  entries: readonly CitationEntry[],
): CitationAggregation {
  const channelCounts = new Map<CitationChannel, number>();
  const channelDomainCounts = new Map<CitationChannel, Map<string, number>>();

  for (const channel of ALL_CITATION_CHANNELS) {
    channelCounts.set(channel, 0);
    channelDomainCounts.set(channel, new Map());
  }

  let totalCount = 0;

  for (const entry of entries) {
    const count =
      typeof entry.count === "number" && Number.isFinite(entry.count) && entry.count > 0
        ? entry.count
        : 0;
    if (count === 0) continue;

    const host = normalizeDomain(entry.domain || entry.url || "");
    const channel = classifyCitationDomain(host || entry.url || "", entry.apiType);

    totalCount += count;
    channelCounts.set(channel, (channelCounts.get(channel) ?? 0) + count);

    if (host) {
      const domainMap = channelDomainCounts.get(channel);
      if (domainMap) {
        domainMap.set(host, (domainMap.get(host) ?? 0) + count);
      }
    }
  }

  const shareByChannel = {} as Record<CitationChannel, number>;
  const channels: CitationChannelSummary[] = ALL_CITATION_CHANNELS.map((channel) => {
    const count = channelCounts.get(channel) ?? 0;
    const sharePct =
      totalCount > 0 ? Number(((count / totalCount) * 100).toFixed(1)) : 0;
    shareByChannel[channel] = sharePct;

    const domainMap = channelDomainCounts.get(channel) ?? new Map<string, number>();
    const topDomains = [...domainMap.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([domain, domainCount]) => ({ domain, count: domainCount }));

    return {
      channel,
      labelKo: CITATION_CHANNEL_LABELS[channel],
      count,
      sharePct,
      topDomains,
    };
  }).sort((a, b) => b.count - a.count || a.channel.localeCompare(b.channel));

  const topChannels = channels.filter((item) => item.count > 0);

  return {
    totalCount,
    channels,
    shareByChannel,
    topChannels,
  };
}
