import { NextRequest, NextResponse } from "next/server";
import { dbWithToken } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // JWT 토큰 추출
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Missing or invalid authorization header" },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const db = dbWithToken(token);

    const jobId = params.id;

    if (!jobId) {
      return NextResponse.json({ error: "Missing job ID" }, { status: 400 });
    }

    // 작업 조회 (RLS를 통해 소유자 확인)
    const { data: job, error: jobError } = await db
      .from("overview_jobs")
      .select(
        `
        id,
        notebook_id,
        status,
        outline,
        script,
        shownotes,
        created_at,
        updated_at
      `
      )
      .eq("id", jobId)
      .single();

    if (jobError) {
      console.error("Error fetching overview job:", jobError);

      // RLS 정책에 의해 접근이 거부된 경우 403 반환
      if (
        jobError.code === "PGRST116" ||
        jobError.message?.includes("permission denied")
      ) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }

      return NextResponse.json(
        { error: "Overview job not found" },
        { status: 404 }
      );
    }

    if (!job) {
      return NextResponse.json(
        { error: "Overview job not found" },
        { status: 404 }
      );
    }

    // 결과 반환
    return NextResponse.json({
      id: job.id,
      notebook_id: job.notebook_id,
      status: job.status,
      outline: job.outline,
      script: job.script,
      shownotes: job.shownotes,
      created_at: job.created_at,
      updated_at: job.updated_at,
    });
  } catch (error) {
    console.error("Overview job GET API error:", error);

    // 에러 ID 생성 (로깅용)
    const errorId = `overview_get_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    console.error(`Error ID: ${errorId}`, error);

    return NextResponse.json(
      {
        error: "Internal server error",
        errorId: errorId,
      },
      { status: 500 }
    );
  }
}
