import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const db = dbWithToken(jwt);

    const { searchParams } = new URL(req.url);
    const notebook_id = searchParams.get("notebook_id");
    const limit = Math.min(
      Math.max(parseInt(searchParams.get("limit") || "20"), 1),
      50
    );

    let query = db
      .from("sources")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (notebook_id) {
      query = query.eq("notebook_id", notebook_id);
    }

    const { data: sources, error } = await query;

    if (error) {
      console.error("Error fetching sources:", error);
      return NextResponse.json(
        { error: "Failed to fetch sources", error_id: "sources_fetch_error" },
        { status: 403 }
      );
    }

    return NextResponse.json(sources);
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error", error_id: "sources_unexpected_error" },
      { status: 500 }
    );
  }
}
