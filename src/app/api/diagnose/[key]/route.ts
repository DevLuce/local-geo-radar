import { NextRequest, NextResponse } from "next/server";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import { getDiagnosePayload } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ key: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { key } = await context.params;
    const payload = await getDiagnosePayload(key);

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    return toSafeApiErrorResponse(error);
  }
}
