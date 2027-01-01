import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  computeDailySafetyThreshold,
  fetchWithCacheAndGuard,
  getQuotaSnapshot,
  resetCacheForTests,
  updateQuotaState,
} from "@/lib/genrank/cache";
import { GenRankApiError, parseQuotaHeaders } from "@/lib/genrank/client";

describe("GenRank cache & best-effort quota guard", () => {
  beforeEach(() => {
    resetCacheForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("computes proportional daily safety thresholds for hackathon and standard keys", () => {
    expect(computeDailySafetyThreshold(1000)).toBe(50);
    expect(computeDailySafetyThreshold(500)).toBe(50);
    expect(computeDailySafetyThreshold(100)).toBe(20);
    expect(computeDailySafetyThreshold(50)).toBe(10);
    expect(computeDailySafetyThreshold(null)).toBe(50);
  });

  it("parses GenRank quota and rate-limit response headers accurately", () => {
    const headers = new Headers({
      "x-ratelimit-limit": "30",
      "x-ratelimit-remaining": "28",
      "x-ratelimit-reset": "1798776900",
      "x-quota-limit": "1000",
      "x-quota-remaining": "990",
      "x-quota-month-limit": "10000",
      "x-quota-month-remaining": "9990",
      "x-genrank-stale": "2027-01-01T00:00:00Z",
    });

    const parsed = parseQuotaHeaders(headers);
    expect(parsed.rateLimitLimit).toBe(30);
    expect(parsed.rateLimitRemaining).toBe(28);
    expect(parsed.dailyLimit).toBe(1000);
    expect(parsed.dailyRemaining).toBe(990);
    expect(parsed.monthlyLimit).toBe(10000);
    expect(parsed.monthlyRemaining).toBe(9990);
    expect(parsed.staleAt).toBe("2027-01-01T00:00:00Z");
  });

  it("serves subsequent calls from cache within TTL without re-calling fetcher", async () => {
    const fetcher = vi.fn(async () => ({
      status: 200,
      notModified: false,
      data: { value: 42 },
      etag: 'W/"abc"',
      quota: { dailyLimit: 1000, dailyRemaining: 999 },
      staleAt: null,
    }));

    const first = await fetchWithCacheAndGuard({
      cacheKey: "test:item",
      ttlSeconds: 3600,
      fetcher,
    });
    expect(first.cacheStatus).toBe("live");
    expect(first.data).toEqual({ value: 42 });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const second = await fetchWithCacheAndGuard({
      cacheKey: "test:item",
      ttlSeconds: 3600,
      fetcher,
    });
    expect(second.cacheStatus).toBe("cached");
    expect(second.data).toEqual({ value: 42 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("refreshes cache cleanly on HTTP 304 Not Modified using If-None-Match", async () => {
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(1_000_000);

    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        notModified: false,
        data: { label: "initial" },
        etag: 'W/"v1"',
        quota: { dailyLimit: 1000, dailyRemaining: 900 },
        staleAt: null,
      })
      .mockResolvedValueOnce({
        status: 304,
        notModified: true,
        data: null,
        etag: 'W/"v1"',
        quota: { dailyLimit: 1000, dailyRemaining: 899 },
        staleAt: null,
      });

    await fetchWithCacheAndGuard({
      cacheKey: "test:etag",
      ttlSeconds: 60,
      fetcher,
    });

    // Advance past TTL so conditional request is sent
    nowSpy.mockReturnValue(1_000_000 + 61_000);

    const refreshed = await fetchWithCacheAndGuard({
      cacheKey: "test:etag",
      ttlSeconds: 60,
      fetcher,
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1]?.[0]?.etag).toBe('W/"v1"');
    expect(refreshed.cacheStatus).toBe("cached");
    expect(refreshed.data).toEqual({ label: "initial" });
    expect(getQuotaSnapshot().dailyRemaining).toBe(899);
  });

  it("protects quota by returning stale cached data or throwing 429 QUOTA_GUARDED when uncached", async () => {
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(2_000_000);

    const fetcher = vi.fn().mockResolvedValue({
      status: 200,
      notModified: false,
      data: { region: "seoul-gangnam" },
      etag: null,
      quota: { dailyLimit: 100, dailyRemaining: 18 },
      staleAt: null,
    });

    await fetchWithCacheAndGuard({
      cacheKey: "test:guarded",
      ttlSeconds: 10,
      fetcher,
    });

    // Expire TTL while remaining (18) < proportional threshold (20 for 100/day key)
    nowSpy.mockReturnValue(2_000_000 + 20_000);

    const staleFallback = await fetchWithCacheAndGuard({
      cacheKey: "test:guarded",
      ttlSeconds: 10,
      fetcher,
    });
    expect(staleFallback.cacheStatus).toBe("quota_guarded");
    expect(staleFallback.data).toEqual({ region: "seoul-gangnam" });
    expect(staleFallback.notice).toContain("안전선");
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Uncached key under low quota throws clean 429 QUOTA_GUARDED
    await expect(
      fetchWithCacheAndGuard({
        cacheKey: "test:uncached",
        ttlSeconds: 10,
        fetcher,
      }),
    ).rejects.toMatchObject({
      name: "GenRankApiError",
      status: 429,
      code: "QUOTA_GUARDED",
    });
  });

  it("degrades gracefully to stale cache when upstream responds 429 or 503", async () => {
    const nowSpy = vi.spyOn(Date, "now");
    nowSpy.mockReturnValue(3_000_000);

    updateQuotaState({ dailyLimit: 1000, dailyRemaining: 500 });

    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        notModified: false,
        data: { score: 77 },
        etag: null,
        quota: { dailyLimit: 1000, dailyRemaining: 499 },
        staleAt: null,
      })
      .mockRejectedValueOnce(
        new GenRankApiError({
          message: "Rate limited",
          status: 429,
          code: "RATE_LIMITED",
          retryAfterSeconds: 30,
        }),
      );

    await fetchWithCacheAndGuard({
      cacheKey: "test:429",
      ttlSeconds: 10,
      fetcher,
    });

    nowSpy.mockReturnValue(3_000_000 + 20_000);

    const degraded = await fetchWithCacheAndGuard({
      cacheKey: "test:429",
      ttlSeconds: 10,
      fetcher,
    });
    expect(degraded.cacheStatus).toBe("quota_guarded");
    expect(degraded.data).toEqual({ score: 77 });
    expect(degraded.notice).toContain("한도");
  });
});
