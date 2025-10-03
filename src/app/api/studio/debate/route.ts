import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";
import { generateDebate, convertApiSourcesToSources } from "@/lib/llm/studio";
import { saveStudioResult } from "@/lib/db/studio";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // JWT 토큰 추출 및 검증
    const token = extractBearerToken(request);
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { notebookId } = await request.json();
    if (!notebookId) {
      return NextResponse.json(
        { error: "Notebook ID is required" },
        { status: 400 }
      );
    }

    // 노트북 소스들 가져오기
    const supabase = dbWithToken(token);
    const { data: sources, error: sourcesError } = await supabase
      .from("sources")
      .select("*")
      .eq("notebook_id", notebookId);

    if (sourcesError) {
      console.error("Error fetching sources:", sourcesError);
      return NextResponse.json(
        { error: "Failed to fetch sources" },
        { status: 500 }
      );
    }

    if (!sources || sources.length === 0) {
      return NextResponse.json(
        { error: "At least one source is required to create debate" },
        { status: 400 }
      );
    }

    // 가상 토론 생성
    const studioSources = convertApiSourcesToSources(sources);
    const content = await generateDebate(studioSources);
    if (!content) {
      return NextResponse.json(
        { error: "Failed to generate debate" },
        { status: 500 }
      );
    }

    // 결과 저장
    const saved = await saveStudioResult(notebookId, "debate", content, token);
    if (!saved) {
      console.error("Failed to save debate result");
      // 저장 실패해도 생성된 내용은 반환
    }

    return NextResponse.json({ content });
  } catch (error) {
    console.error("Error creating debate:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
