import { NextResponse } from "next/server";
import { getQuotaSnapshot } from "@/lib/genrank/cache";
import { GenRankApiError } from "@/lib/genrank/client";

export function toSafeApiErrorResponse(error: unknown): NextResponse {
  const quota = getQuotaSnapshot();

  if (error instanceof GenRankApiError) {
    const status =
      error.status === 400 ||
      error.status === 401 ||
      error.status === 403 ||
      error.status === 404 ||
      error.status === 429 ||
      error.status === 502 ||
      error.status === 503
        ? error.status
        : 503;

    const headers = new Headers();
    if (
      typeof error.retryAfterSeconds === "number" &&
      error.retryAfterSeconds > 0
    ) {
      headers.set("Retry-After", String(error.retryAfterSeconds));
    }

    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        retryAfterSeconds: error.retryAfterSeconds,
        quota,
        attribution: "Source: GenRank.com",
      },
      { status, headers },
    );
  }

  return NextResponse.json(
    {
      error:
        "일시적인 오류로 데이터를 불러오지 못했어요. 잠시 후 새로고침하거나 다시 시도해 주세요.",
      code: "UPSTREAM_UNAVAILABLE",
      quota,
      attribution: "Source: GenRank.com",
    },
    { status: 503 },
  );
}
