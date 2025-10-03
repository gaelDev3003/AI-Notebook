import { NextRequest, NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/http/auth";
import { dbWithToken } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const enabled = process.env.ENABLE_DEBUG_ROUTES === "true";
  if (!enabled)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const token = extractBearerToken(req);

    if (!token) {
      return NextResponse.json(
        { error: "Missing Authorization header" },
        { status: 401 }
      );
    }

    const db = dbWithToken(token);

    // Test RPC function
    const { data: rpcData, error: rpcError } = await db.rpc("whoami");

    if (rpcError) {
      return NextResponse.json(
        { error: "RPC whoami failed", details: rpcError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      userIdFromRPC: rpcData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
