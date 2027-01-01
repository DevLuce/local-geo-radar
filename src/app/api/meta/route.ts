import { NextResponse } from "next/server";
import { toSafeApiErrorResponse } from "@/lib/genrank/http-error";
import { getRegionalMetaPayload } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  try {
    const payload = await getRegionalMetaPayload();
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=21600",
      },
    });
  } catch (error) {
    return toSafeApiErrorResponse(error);
  }
}
