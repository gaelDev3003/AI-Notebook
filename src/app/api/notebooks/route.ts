import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";

export const runtime = "nodejs";

// GET /api/notebooks - 사용자의 노트북 목록 조회
export async function GET(request: NextRequest) {
  try {
    // Extract JWT token
    const token = extractBearerToken(request);
    if (!token) {
      return NextResponse.json(
        { error: "Missing Authorization header" },
        { status: 401 }
      );
    }

    const db = dbWithToken(token);

    // 사용자의 노트북 목록 조회 (created_at desc) - RLS가 자동으로 스코프 적용
    const { data: notebooks, error } = await db
      .from("notebooks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching notebooks:", error);
      return NextResponse.json(
        {
          error: "Failed to fetch notebooks",
          error_id: "notebooks_fetch_error",
        },
        { status: 403 }
      );
    }

    return NextResponse.json(notebooks);
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error", error_id: "notebooks_unexpected_error" },
      { status: 500 }
    );
  }
}

// POST /api/notebooks - 새 노트북 생성
export async function POST(request: NextRequest) {
  try {
    // Extract JWT token
    const token = extractBearerToken(request);
    if (!token) {
      return NextResponse.json(
        { error: "Missing Authorization header" },
        { status: 401 }
      );
    }

    const db = dbWithToken(token);

    // 요청 본문 파싱
    const body = await request.json();
    const { title } = body;

    if (!title || typeof title !== "string") {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    // 새 노트북 생성 - RLS가 자동으로 owner 설정
    const { data: notebook, error } = await db
      .from("notebooks")
      .insert({
        title: title.trim(),
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error creating notebook:", error);
      return NextResponse.json(
        { error: "Failed to create notebook" },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: notebook.id }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error", error_id: "notebooks_unexpected_error" },
      { status: 500 }
    );
  }
}
