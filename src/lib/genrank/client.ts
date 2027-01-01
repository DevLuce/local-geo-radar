import type {
  GenRankBulkQuestionResultsResponseRaw,
  GenRankCategoriesResponseRaw,
  GenRankQuestionResultsResponseRaw,
  GenRankRegionsResponseRaw,
  GenRankRunsResponseRaw,
  QuotaSnapshot,
} from "@/lib/genrank/types";

const DEFAULT_BASE_URL = "https://www.genrank.com/api/v2";
const DEFAULT_TIMEOUT_MS = 15_000;

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "GenRank API client is server-only and must never be imported or invoked in browser code.",
    );
  }
}

assertServerRuntime();

export interface GenRankRequestOptions {
  etag?: string | null;
  revalidateSeconds?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface GenRankFetchResult<T> {
  status: number;
  notModified: boolean;
  data: T | null;
  etag: string | null;
  quota: Partial<QuotaSnapshot>;
  staleAt: string | null;
}

export class GenRankApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds: number | null;
  readonly quota: Partial<QuotaSnapshot>;

  constructor(params: {
    message: string;
    status: number;
    code: string;
    retryAfterSeconds?: number | null;
    quota?: Partial<QuotaSnapshot>;
  }) {
    super(params.message);
    this.name = "GenRankApiError";
    this.status = params.status;
    this.code = params.code;
    this.retryAfterSeconds = params.retryAfterSeconds ?? null;
    this.quota = params.quota ?? {};
  }
}

function parseOptionalInt(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseQuotaHeaders(headers: Headers): Partial<QuotaSnapshot> {
  const rateLimitLimit = parseOptionalInt(headers.get("x-ratelimit-limit"));
  const rateLimitRemaining = parseOptionalInt(headers.get("x-ratelimit-remaining"));
  const rateLimitReset = parseOptionalInt(headers.get("x-ratelimit-reset"));
  const dailyLimit = parseOptionalInt(headers.get("x-quota-limit"));
  const dailyRemaining = parseOptionalInt(headers.get("x-quota-remaining"));
  const monthlyLimit = parseOptionalInt(headers.get("x-quota-month-limit"));
  const monthlyRemaining = parseOptionalInt(headers.get("x-quota-month-remaining"));
  const staleAt = headers.get("x-genrank-stale");

  return {
    ...(rateLimitLimit !== null ? { rateLimitLimit } : {}),
    ...(rateLimitRemaining !== null ? { rateLimitRemaining } : {}),
    ...(rateLimitReset !== null ? { rateLimitReset } : {}),
    ...(dailyLimit !== null ? { dailyLimit } : {}),
    ...(dailyRemaining !== null ? { dailyRemaining } : {}),
    ...(monthlyLimit !== null ? { monthlyLimit } : {}),
    ...(monthlyRemaining !== null ? { monthlyRemaining } : {}),
    staleAt: staleAt ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function resolveApiConfig(): { apiKey: string; baseUrl: string } {
  const apiKey = (process.env.GENRANK_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new GenRankApiError({
      message: "GENRANK_API_KEY 환경변수가 설정되지 않았습니다.",
      status: 503,
      code: "MISSING_API_KEY",
    });
  }

  const baseUrl = (process.env.GENRANK_API_BASE_URL ?? DEFAULT_BASE_URL)
    .trim()
    .replace(/\/+$/, "");

  return {
    apiKey,
    baseUrl: baseUrl || DEFAULT_BASE_URL,
  };
}

export async function genrankFetch<T>(
  pathWithQuery: string,
  options: GenRankRequestOptions = {},
): Promise<GenRankFetchResult<T>> {
  assertServerRuntime();
  const { apiKey, baseUrl } = resolveApiConfig();
  const fetchFn = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
  };
  if (options.etag) {
    headers["If-None-Match"] = options.etag;
  }

  const url = `${baseUrl}${pathWithQuery.startsWith("/") ? pathWithQuery : `/${pathWithQuery}`}`;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  const requestInit: RequestInit & { next?: { revalidate: number } } = {
    method: "GET",
    headers,
    signal: controller.signal,
  };

  if (typeof options.revalidateSeconds === "number" && options.revalidateSeconds > 0) {
    requestInit.next = { revalidate: options.revalidateSeconds };
  }

  let response: Response;
  try {
    response = await fetchFn(url, requestInit);
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    throw new GenRankApiError({
      message: isAbort
        ? "데이터를 불러오는 시간이 너무 오래 걸려 요청이 중단되었어요. 잠시 후 다시 시도해 주세요."
        : "데이터 서버와 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
      status: 503,
      code: isAbort ? "UPSTREAM_TIMEOUT" : "NETWORK_ERROR",
    });
  } finally {
    clearTimeout(timeoutHandle);
  }

  const quota = parseQuotaHeaders(response.headers);
  const etag = response.headers.get("etag");
  const staleAt = response.headers.get("x-genrank-stale");

  if (response.status === 304) {
    return {
      status: 304,
      notModified: true,
      data: null,
      etag: etag ?? options.etag ?? null,
      quota,
      staleAt,
    };
  }

  if (!response.ok) {
    let code = `HTTP_${response.status}`;
    let message = `GenRank API 오류 (HTTP ${response.status})`;
    let retryAfterSeconds = parseOptionalInt(response.headers.get("retry-after"));

    try {
      const body = (await response.json()) as {
        code?: string;
        error?: string;
        retry_after_seconds?: number;
      };
      if (typeof body.code === "string" && body.code.length > 0) {
        code = body.code;
      }
      if (typeof body.error === "string" && body.error.length > 0) {
        message = body.error;
      }
      if (
        retryAfterSeconds === null &&
        typeof body.retry_after_seconds === "number" &&
        Number.isFinite(body.retry_after_seconds)
      ) {
        retryAfterSeconds = Math.ceil(body.retry_after_seconds);
      }
    } catch {
      // Non-JSON error response; keep status-based safe message without leaking secrets.
    }

    throw new GenRankApiError({
      message,
      status: response.status,
      code,
      retryAfterSeconds,
      quota,
    });
  }

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch {
    throw new GenRankApiError({
      message: "GenRank API 응답 JSON 파싱에 실패했습니다.",
      status: 502,
      code: "INVALID_JSON",
      quota,
    });
  }

  return {
    status: response.status,
    notModified: false,
    data,
    etag,
    quota,
    staleAt,
  };
}

export function fetchRegionalRuns(
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankRunsResponseRaw>> {
  return genrankFetch<GenRankRunsResponseRaw>(
    "/runs?language=ko&scope=regional&weeks=4",
    options,
  );
}

export function fetchRegions(
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankRegionsResponseRaw>> {
  return genrankFetch<GenRankRegionsResponseRaw>("/regions?language=ko", options);
}

export function fetchCategories(
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankCategoriesResponseRaw>> {
  return genrankFetch<GenRankCategoriesResponseRaw>(
    "/categories?language=ko&limit=1000",
    options,
  );
}

export function fetchRegionalQuestionResult(
  questionSlug: string,
  regionIdOrSlug?: string | null,
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankQuestionResultsResponseRaw>> {
  const params = new URLSearchParams({ language: "ko" });
  if (regionIdOrSlug) {
    params.set("region_id", regionIdOrSlug);
  }
  return genrankFetch<GenRankQuestionResultsResponseRaw>(
    `/questions/${encodeURIComponent(questionSlug)}/results?${params.toString()}`,
    options,
  );
}

export function fetchBulkQuestionResults(
  slugs: readonly string[],
  options?: GenRankRequestOptions,
): Promise<GenRankFetchResult<GenRankBulkQuestionResultsResponseRaw>> {
  const uniqueSlugs = [...new Set(slugs.filter((s) => s.trim().length > 0))].slice(0, 50);
  const params = new URLSearchParams({
    language: "ko",
    slugs: uniqueSlugs.join(","),
  });
  return genrankFetch<GenRankBulkQuestionResultsResponseRaw>(
    `/questions/results?${params.toString()}`,
    options,
  );
}
