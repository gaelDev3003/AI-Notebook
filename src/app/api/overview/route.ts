import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { dbWithToken } from "@/lib/supabase";
import crypto from "crypto";

export const runtime = "nodejs";

// 프롬프트 버전 상수
const PROMPT_VERSION = "p0w5-overview_v1";

// 환경 변수에서 설정 가져오기
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OV_MAX_TOKENS = parseInt(process.env.OV_MAX_TOKENS || "4000");
const OV_REQ_TIMEOUT_MS = parseInt(process.env.OV_REQ_TIMEOUT_MS || "60000");

if (!OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  timeout: OV_REQ_TIMEOUT_MS,
});

interface Source {
  id: string;
  title: string;
  content: string;
  url: string;
}

// request_hash 생성 함수
function generateRequestHash(
  notebookId: string,
  sourceIds: string[],
  userInput: string | null
): string {
  const sortedSourceIds = [...sourceIds].sort();
  const data = {
    notebook_id: notebookId,
    source_ids: sortedSourceIds,
    user_input: userInput || "",
    prompt_version: PROMPT_VERSION,
  };

  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

// LLM 파이프라인: outline → script → critique
async function processOverviewPipeline(
  sources: Source[],
  userInput: string | null
): Promise<{
  outline: string;
  script: string;
  shownotes: string;
}> {
  const sourcesText = sources
    .map((source, index) => `S${index + 1}: ${source.title}\n${source.content}`)
    .join("\n\n");

  // 1단계: Outline 생성
  const outlinePrompt = `다음 소스들을 바탕으로 개요(outline)를 작성해주세요.

소스 정보:
${sourcesText}

${userInput ? `사용자 요청: ${userInput}` : ""}

요구사항:
- 주요 주제와 하위 주제를 명확히 구분
- 각 문단 끝에 해당하는 소스 번호를 [S#] 형식으로 포함
- 3-5개의 주요 섹션으로 구성
- 각 섹션은 2-3문장으로 요약`;

  const outlineResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "system", content: outlinePrompt }],
    max_tokens: Math.floor(OV_MAX_TOKENS * 0.3),
    temperature: 0.2,
  });

  const outline = outlineResponse.choices[0]?.message?.content || "";

  // 2단계: Script 생성
  const scriptPrompt = `다음 개요를 바탕으로 팟캐스트 스크립트를 작성해주세요.

개요:
${outline}

소스 정보:
${sourcesText}

요구사항:
- 자연스러운 대화체로 작성
- 두 명의 호스트가 번갈아가며 진행
- 각 문단 끝에 해당하는 소스 번호를 [S#] 형식으로 포함
- 전체 길이는 5-10분 분량 (약 800-1200단어)
- 흥미로운 질문과 답변으로 구성`;

  const scriptResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "system", content: scriptPrompt }],
    max_tokens: Math.floor(OV_MAX_TOKENS * 0.5),
    temperature: 0.3,
  });

  const script = scriptResponse.choices[0]?.message?.content || "";

  // 3단계: Critique/Shownotes 생성
  const critiquePrompt = `다음 팟캐스트 스크립트를 바탕으로 쇼노트와 비판적 분석을 작성해주세요.

스크립트:
${script}

소스 정보:
${sourcesText}

요구사항:
- 주요 포인트와 핵심 메시지 요약
- 각 문단의 소스 인용 [S#] 확인 및 검증
- 추가로 다뤄볼 수 있는 주제나 질문 제안
- 전체적인 내용의 균형성과 객관성 평가
- 각 문단 끝에 해당하는 소스 번호를 [S#] 형식으로 포함`;

  const critiqueResponse = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "system", content: critiquePrompt }],
    max_tokens: Math.floor(OV_MAX_TOKENS * 0.2),
    temperature: 0.2,
  });

  const shownotes = critiqueResponse.choices[0]?.message?.content || "";

  return { outline, script, shownotes };
}

export async function POST(request: NextRequest) {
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

    // 요청 본문 파싱
    const body = await request.json();
    const { notebookId, userInput } = body;

    if (!notebookId) {
      return NextResponse.json(
        { error: "Missing required field: notebookId" },
        { status: 400 }
      );
    }

    // 노트북 존재 확인
    const { data: notebook, error: notebookError } = await db
      .from("notebooks")
      .select("id, title")
      .eq("id", notebookId)
      .single();

    if (notebookError || !notebook) {
      return NextResponse.json(
        { error: "Notebook not found" },
        { status: 404 }
      );
    }

    // 소스 개수 확인
    const { data: sources, error: sourcesError } = await db
      .from("sources")
      .select("id, title, content, url")
      .eq("notebook_id", notebookId);

    if (sourcesError) {
      console.error("Error fetching sources:", sourcesError);
      return NextResponse.json(
        { error: "Failed to fetch sources" },
        { status: 500 }
      );
    }

    if (!sources || sources.length < 1) {
      return NextResponse.json(
        { error: "At least one source is required to create overview" },
        { status: 400 }
      );
    }

    // request_hash 생성
    const sourceIds = sources.map((s) => s.id);
    const requestHash = generateRequestHash(notebookId, sourceIds, userInput);

    // 기존 작업 확인 (idempotency)
    const { data: existingJob, error: existingJobError } = await db
      .from("overview_jobs")
      .select("id, status")
      .eq("notebook_id", notebookId)
      .eq("request_hash", requestHash)
      .single();

    if (existingJob && !existingJobError) {
      return NextResponse.json(
        {
          id: existingJob.id,
          reuse: true,
          status: existingJob.status,
        },
        { status: 409 }
      );
    }

    // 새 작업 생성
    const { data: newJob, error: createError } = await db
      .from("overview_jobs")
      .insert({
        notebook_id: notebookId,
        status: "pending",
        request_hash: requestHash,
      })
      .select("id")
      .single();

    if (createError) {
      console.error("Error creating overview job:", createError);
      return NextResponse.json(
        { error: "Failed to create overview job" },
        { status: 500 }
      );
    }

    // 비동기로 처리 시작
    processOverviewJob(db, newJob.id, sources, userInput).catch((error) => {
      console.error("Overview job processing error:", error);
    });

    return NextResponse.json({
      id: newJob.id,
      status: "pending",
    });
  } catch (error) {
    console.error("Overview API error:", error);

    // 에러 ID 생성 (로깅용)
    const errorId = `overview_${Date.now()}_${Math.random()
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

// 비동기 작업 처리 함수
async function processOverviewJob(
  db: any,
  jobId: string,
  sources: Source[],
  userInput: string | null
) {
  try {
    // 상태를 processing으로 업데이트
    await db
      .from("overview_jobs")
      .update({
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);

    // LLM 파이프라인 실행
    const { outline, script, shownotes } = await processOverviewPipeline(
      sources,
      userInput
    );

    // 결과를 completed로 업데이트
    await db
      .from("overview_jobs")
      .update({
        status: "completed",
        outline,
        script,
        shownotes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  } catch (error) {
    console.error("Overview job processing failed:", error);

    // 상태를 failed로 업데이트
    await db
      .from("overview_jobs")
      .update({
        status: "failed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId);
  }
}
