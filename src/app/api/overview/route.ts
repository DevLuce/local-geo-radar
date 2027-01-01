import { NextRequest, NextResponse } from "next/server";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import { getOverviewPayload } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const industry = searchParams.get("industry");
    const rawLimit = searchParams.get("limit");
    const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : null;

    const payload = await getOverviewPayload({
      industry,
      limit: Number.isFinite(parsedLimit) ? parsedLimit : null,
    });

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
