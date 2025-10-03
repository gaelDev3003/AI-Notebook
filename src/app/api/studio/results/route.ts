import { NextRequest, NextResponse } from "next/server";
import { extractBearerToken } from "@/lib/db/notebookClient";
import { getStudioResults } from "@/lib/db/studio";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    // JWT 토큰 추출 및 검증
    const token = extractBearerToken(request);
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const notebookId = searchParams.get("notebookId");

    if (!notebookId) {
      return NextResponse.json(
        { error: "Notebook ID is required" },
        { status: 400 }
      );
    }

    // Studio 결과 조회
    const results = await getStudioResults(notebookId, token);

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Error fetching studio results:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
