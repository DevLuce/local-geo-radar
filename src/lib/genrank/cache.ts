import {
  GenRankApiError,
  fetchBulkQuestionResults,
  fetchCategories,
  fetchRegionalQuestionResult,
  fetchRegionalRuns,
  fetchRegions,
  type GenRankFetchResult,
  type GenRankRequestOptions,
} from "@/lib/genrank/client";
import type {
  CacheStatus,
  GenRankBulkQuestionResultsResponseRaw,
  GenRankCategoriesResponseRaw,
  GenRankQuestionResultsResponseRaw,
  GenRankRegionsResponseRaw,
  GenRankRunsResponseRaw,
  QuotaSnapshot,
} from "@/lib/genrank/types";

/**
 * Cache & Best-Effort Quota Guard
 *
 * NOTE: In serverless deployments (e.g., Vercel Functions), process memory is
 * per-instance and NOT a globally atomic distributed counter. This module pairs
 * Next.js Data Cache (`next: { revalidate }`) with best-effort per-instance
 * ETag + `X-Quota-Remaining` tracking to prevent accidental quota exhaustion
 * without requiring an external DB or Redis instance.
 */

export const META_REVALIDATE_SECONDS = 6 * 60 * 60; // 6 hours
export const DATA_REVALIDATE_SECONDS = 24 * 60 * 60; // 24 hours
const MAX_MEMORY_ENTRIES = 200;

interface MemoryCacheEntry<T> {
  data: T;
  etag: string | null;
  fetchedAtMs: number;
  expiresAtMs: number;
}

export interface CachedPayload<T> {
  data: T;
  cacheStatus: CacheStatus;
  quota: QuotaSnapshot;
  notice: string | null;
}

const memoryCache = new Map<string, MemoryCacheEntry<unknown>>();

let quotaState: QuotaSnapshot = {
  rateLimitLimit: null,
  rateLimitRemaining: null,
  rateLimitReset: null,
  dailyLimit: null,
  dailyRemaining: null,
  monthlyLimit: null,
  monthlyRemaining: null,
  staleAt: null,
  updatedAt: null,
  safetyThreshold: 50,
  isLowQuota: false,
};

/**
 * Computes a proportional daily safety reserve:
 * - Hackathon keys (1,000/day): reserve 50 calls
 * - Standard / Sunday keys (100/day): reserve 20 calls (20% of daily limit, min 10)
 */
export function computeDailySafetyThreshold(dailyLimit: number | null): number {
  if (dailyLimit === null || !Number.isFinite(dailyLimit) || dailyLimit <= 0) {
    return 50;
  }
  if (dailyLimit >= 500) {
    return 50;
  }
  return Math.max(10, Math.min(50, Math.floor(dailyLimit * 0.2)));
}

function evaluateIsLowQuota(snapshot: QuotaSnapshot, nowSec: number): boolean {
  if (
    snapshot.dailyRemaining !== null &&
    snapshot.dailyRemaining <= snapshot.safetyThreshold
  ) {
    return true;
  }
  if (snapshot.monthlyRemaining !== null && snapshot.monthlyRemaining <= 20) {
    return true;
  }
  if (
    snapshot.rateLimitRemaining !== null &&
    snapshot.rateLimitRemaining <= 0 &&
    snapshot.rateLimitReset !== null &&
    snapshot.rateLimitReset > nowSec
  ) {
    return true;
  }
  return false;
}

export function updateQuotaState(partial: Partial<QuotaSnapshot>): QuotaSnapshot {
  const dailyLimit =
    partial.dailyLimit !== undefined ? partial.dailyLimit : quotaState.dailyLimit;
  const safetyThreshold = computeDailySafetyThreshold(dailyLimit);

  const next: QuotaSnapshot = {
    rateLimitLimit:
      partial.rateLimitLimit !== undefined
        ? partial.rateLimitLimit
        : quotaState.rateLimitLimit,
    rateLimitRemaining:
      partial.rateLimitRemaining !== undefined
        ? partial.rateLimitRemaining
        : quotaState.rateLimitRemaining,
    rateLimitReset:
      partial.rateLimitReset !== undefined
        ? partial.rateLimitReset
        : quotaState.rateLimitReset,
    dailyLimit,
    dailyRemaining:
      partial.dailyRemaining !== undefined
        ? partial.dailyRemaining
        : quotaState.dailyRemaining,
    monthlyLimit:
      partial.monthlyLimit !== undefined
        ? partial.monthlyLimit
        : quotaState.monthlyLimit,
    monthlyRemaining:
      partial.monthlyRemaining !== undefined
        ? partial.monthlyRemaining
        : quotaState.monthlyRemaining,
    staleAt: partial.staleAt !== undefined ? partial.staleAt : quotaState.staleAt,
    updatedAt: partial.updatedAt ?? new Date().toISOString(),
    safetyThreshold,
    isLowQuota: false,
  };

  next.isLowQuota = evaluateIsLowQuota(next, Math.floor(Date.now() / 1000));
  quotaState = next;
  return { ...quotaState };
}

export function getQuotaSnapshot(): QuotaSnapshot {
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    ...quotaState,
    isLowQuota: evaluateIsLowQuota(quotaState, nowSec),
  };
}

function wouldBreachQuotaGuard(estimatedCost: number): boolean {
  const snapshot = getQuotaSnapshot();
  const cost = Math.max(1, estimatedCost);

  if (
    snapshot.dailyRemaining !== null &&
    snapshot.dailyRemaining - cost < snapshot.safetyThreshold
  ) {
    return true;
  }
  if (
    snapshot.monthlyRemaining !== null &&
    snapshot.monthlyRemaining - cost < 20
  ) {
    return true;
  }
  if (
    snapshot.rateLimitRemaining !== null &&
    snapshot.rateLimitRemaining <= 0 &&
    snapshot.rateLimitReset !== null &&
    snapshot.rateLimitReset > Math.floor(Date.now() / 1000)
  ) {
    return true;
  }

  return false;
}

function setMemoryEntry<T>(key: string, entry: MemoryCacheEntry<T>): void {
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  }
  memoryCache.set(key, entry);
  if (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (typeof oldestKey === "string") {
      memoryCache.delete(oldestKey);
    }
  }
}

export function resetCacheForTests(): void {
  memoryCache.clear();
  quotaState = {
    rateLimitLimit: null,
    rateLimitRemaining: null,
    rateLimitReset: null,
    dailyLimit: null,
    dailyRemaining: null,
    monthlyLimit: null,
    monthlyRemaining: null,
    staleAt: null,
    updatedAt: null,
    safetyThreshold: 50,
    isLowQuota: false,
  };
}

export async function fetchWithCacheAndGuard<T>(params: {
  cacheKey: string;
  ttlSeconds: number;
  estimatedQuotaCost?: number;
  fetcher: (options: GenRankRequestOptions) => Promise<GenRankFetchResult<T>>;
  fetchImpl?: typeof fetch;
}): Promise<CachedPayload<T>> {
  const nowMs = Date.now();
  const existing = memoryCache.get(params.cacheKey) as
    | MemoryCacheEntry<T>
    | undefined;

  if (existing && existing.expiresAtMs > nowMs) {
    return {
      data: existing.data,
      cacheStatus: "cached",
      quota: getQuotaSnapshot(),
      notice: null,
    };
  }

  const estimatedCost = params.estimatedQuotaCost ?? 1;

  if (wouldBreachQuotaGuard(estimatedCost)) {
    if (existing) {
      return {
        data: existing.data,
        cacheStatus: "quota_guarded",
        quota: getQuotaSnapshot(),
        notice:
          "오늘 데이터 조회 안전선에 도달해 먼저 불러온 저장 데이터를 보여드리고 있어요.",
      };
    }

    throw new GenRankApiError({
      message:
        "오늘 데이터 조회 안전선에 도달해 새 상권을 바로 불러올 수 없어요. 이미 열린 주요 상권을 먼저 보거나 잠시 후 다시 시도해 주세요.",
      status: 429,
      code: "QUOTA_GUARDED",
      quota: getQuotaSnapshot(),
    });
  }

  try {
    const res = await params.fetcher({
      etag: existing?.etag ?? null,
      revalidateSeconds: params.ttlSeconds,
      fetchImpl: params.fetchImpl,
    });

    const quota = updateQuotaState(res.quota);

    if (res.notModified && existing) {
      const refreshed: MemoryCacheEntry<T> = {
        data: existing.data,
        etag: res.etag ?? existing.etag,
        fetchedAtMs: nowMs,
        expiresAtMs: nowMs + params.ttlSeconds * 1000,
      };
      setMemoryEntry(params.cacheKey, refreshed);
      return {
        data: refreshed.data,
        cacheStatus: "cached",
        quota,
        notice: null,
      };
    }

    if (res.data === null) {
      throw new GenRankApiError({
        message: "데이터 서버에서 빈 응답이 왔어요. 잠시 후 다시 시도해 주세요.",
        status: 502,
        code: "EMPTY_RESPONSE",
        quota,
      });
    }

    const freshEntry: MemoryCacheEntry<T> = {
      data: res.data,
      etag: res.etag,
      fetchedAtMs: nowMs,
      expiresAtMs: nowMs + params.ttlSeconds * 1000,
    };
    setMemoryEntry(params.cacheKey, freshEntry);

    return {
      data: res.data,
      cacheStatus: res.staleAt ? "stale_fallback" : "live",
      quota,
      notice: res.staleAt
        ? `데이터 서버가 잠시 느려져 최근 저장된 결과(${res.staleAt})를 먼저 보여드려요.`
        : null,
    };
  } catch (error) {
    if (error instanceof GenRankApiError && Object.keys(error.quota).length > 0) {
      updateQuotaState(error.quota);
    }

    if (
      existing &&
      error instanceof GenRankApiError &&
      (error.status === 429 || error.status === 503 || error.code === "NETWORK_ERROR")
    ) {
      return {
        data: existing.data,
        cacheStatus: error.status === 429 ? "quota_guarded" : "stale_fallback",
        quota: getQuotaSnapshot(),
        notice:
          error.status === 429
            ? "오늘 데이터 조회 한도에 도달해 먼저 불러온 저장 데이터를 보여드려요."
            : "데이터 서버 응답이 잠시 지연되어 먼저 불러온 저장 데이터를 보여드려요.",
      };
    }

    throw error;
  }
}

export interface RegionalMetaBundle {
  runs: GenRankRunsResponseRaw;
  regions: GenRankRegionsResponseRaw;
  categories: GenRankCategoriesResponseRaw;
}

export async function getCachedRegionalMeta(
  fetchImpl?: typeof fetch,
): Promise<CachedPayload<RegionalMetaBundle>> {
  const [runsRes, regionsRes, categoriesRes] = await Promise.all([
    fetchWithCacheAndGuard<GenRankRunsResponseRaw>({
      cacheKey: "meta:runs:regional:ko",
      ttlSeconds: META_REVALIDATE_SECONDS,
      estimatedQuotaCost: 1,
      fetcher: (opts) => fetchRegionalRuns(opts),
      fetchImpl,
    }),
    fetchWithCacheAndGuard<GenRankRegionsResponseRaw>({
      cacheKey: "meta:regions:ko",
      ttlSeconds: META_REVALIDATE_SECONDS,
      estimatedQuotaCost: 1,
      fetcher: (opts) => fetchRegions(opts),
      fetchImpl,
    }),
    fetchWithCacheAndGuard<GenRankCategoriesResponseRaw>({
      cacheKey: "meta:categories:ko",
      ttlSeconds: META_REVALIDATE_SECONDS,
      estimatedQuotaCost: 1,
      fetcher: (opts) => fetchCategories(opts),
      fetchImpl,
    }),
  ]);

  const statuses: CacheStatus[] = [
    runsRes.cacheStatus,
    regionsRes.cacheStatus,
    categoriesRes.cacheStatus,
  ];
  const cacheStatus: CacheStatus = statuses.includes("quota_guarded")
    ? "quota_guarded"
    : statuses.includes("stale_fallback")
      ? "stale_fallback"
      : statuses.includes("live")
        ? "live"
        : "cached";

  const notice = runsRes.notice ?? regionsRes.notice ?? categoriesRes.notice;

  return {
    data: {
      runs: runsRes.data,
      regions: regionsRes.data,
      categories: categoriesRes.data,
    },
    cacheStatus,
    quota: getQuotaSnapshot(),
    notice,
  };
}

export function getCachedRegionalQuestion(
  questionSlug: string,
  regionIdOrSlug?: string | null,
  fetchImpl?: typeof fetch,
): Promise<CachedPayload<GenRankQuestionResultsResponseRaw>> {
  return fetchWithCacheAndGuard<GenRankQuestionResultsResponseRaw>({
    cacheKey: `question:ko:${questionSlug}`,
    ttlSeconds: DATA_REVALIDATE_SECONDS,
    estimatedQuotaCost: 1,
    fetcher: (opts) => fetchRegionalQuestionResult(questionSlug, regionIdOrSlug, opts),
    fetchImpl,
  });
}

export async function getCachedBulkRegionalQuestions(
  slugs: readonly string[],
  fetchImpl?: typeof fetch,
): Promise<CachedPayload<GenRankBulkQuestionResultsResponseRaw>> {
  const sortedSlugs = [...new Set(slugs.filter((s) => s.trim().length > 0))]
    .sort()
    .slice(0, 50);

  const payload = await fetchWithCacheAndGuard<GenRankBulkQuestionResultsResponseRaw>({
    cacheKey: `bulk-questions:ko:${sortedSlugs.join(",")}`,
    ttlSeconds: DATA_REVALIDATE_SECONDS,
    estimatedQuotaCost: Math.max(1, sortedSlugs.length),
    fetcher: (opts) => fetchBulkQuestionResults(sortedSlugs, opts),
    fetchImpl,
  });

  // Warm per-question memory cache from bulk results so drilling down from
  // `/` overview into `/diagnose/[key]` or `/report/[key]` avoids redundant API calls.
  const nowMs = Date.now();
  const expiresAtMs = nowMs + DATA_REVALIDATE_SECONDS * 1000;
  for (const item of payload.data.results ?? []) {
    const slug = item.question?.slug;
    if (!slug) continue;
    const key = `question:ko:${slug}`;
    const existing = memoryCache.get(key);
    if (!existing || existing.expiresAtMs <= nowMs) {
      setMemoryEntry(key, {
        data: item,
        etag: null,
        fetchedAtMs: nowMs,
        expiresAtMs,
      });
    }
  }

  return payload;
}
