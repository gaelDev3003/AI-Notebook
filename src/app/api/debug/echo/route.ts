import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const enabled = process.env.ENABLE_DEBUG_ROUTES === "true";
  if (!enabled)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const authHeader = req.headers.get("authorization");

  return NextResponse.json({
    seenAuthorizationHeader: !!authHeader,
    authorizationPrefix: authHeader?.startsWith("Bearer ") ? "Bearer" : null,
    timestamp: new Date().toISOString(),
  });
}
