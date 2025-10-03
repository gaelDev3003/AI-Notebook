import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { dbWithToken } from "@/lib/supabase";

export const runtime = "nodejs";

// 프롬프트 버전 상수
const PROMPT_VERSION = "p0w4-qa_v1";

// 환경 변수에서 설정 가져오기
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MAX_TOKENS = parseInt(process.env.MAX_TOKENS || "2000");
const REQ_TIMEOUT_MS = parseInt(process.env.REQ_TIMEOUT_MS || "30000");

if (!OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  timeout: REQ_TIMEOUT_MS,
});

// Q&A 프롬프트 템플릿
const QA_PROMPT_TEMPLATE = `당신은 주어진 소스 자료를 기반으로 질문에 답변하는 AI 어시스턴트입니다.

규칙:
1. 사용자의 질문에 정확하고 도움이 되는 답변을 제공하세요
2. 답변은 주어진 소스 자료를 기반으로 하며, [S#] 형식으로 소스를 인용해야 합니다 (S1, S2, S3...)
3. 답변이 여러 소스에 걸쳐 있다면 관련된 모든 소스를 인용하세요
4. 답변은 명확하고 이해하기 쉽게 작성하세요
5. 소스에 없는 정보는 추측하지 말고, 소스에 기반한 정보만 제공하세요

사용자 질문: {question}

소스 자료:
{sources}

답변:`;

interface Source {
  id: string;
  title: string;
  content: string;
  url: string;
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
    const { notebookId, message } = body;

    if (!notebookId || !message) {
      return NextResponse.json(
        { error: "Missing required fields: notebookId, message" },
        { status: 400 }
      );
    }

    // 노트북 존재 확인 및 소스 개수 확인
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
        { error: "At least one source is required to start a chat" },
        { status: 400 }
      );
    }

    // 사용자 메시지를 데이터베이스에 저장
    const { error: messageError } = await db.from("messages").insert({
      notebook_id: notebookId,
      role: "user",
      content: message,
      source_ids: [],
    });

    if (messageError) {
      console.error("Error saving user message:", messageError);
      return NextResponse.json(
        { error: "Failed to save message" },
        { status: 500 }
      );
    }

    // 프롬프트 생성
    const sourcesText = sources
      .map(
        (source, index) => `S${index + 1}: ${source.title}\n${source.content}`
      )
      .join("\n\n");

    const prompt = QA_PROMPT_TEMPLATE.replace("{question}", message).replace(
      "{sources}",
      sourcesText
    );

    // OpenAI 스트리밍 요청
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: prompt,
        },
      ],
      max_tokens: MAX_TOKENS,
      temperature: 0.7,
      stream: true,
    });

    // SSE 응답 생성
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let assistantMessage = "";
        const sourceIds: string[] = [];

        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              assistantMessage += content;

              // SSE 데이터 전송
              const data = JSON.stringify({
                type: "content",
                content: content,
              });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }

          // 인용된 소스 ID 추출 ([S1], [S2] 등)
          const citationMatches = assistantMessage.match(/\[S(\d+)\]/g);
          if (citationMatches) {
            for (const match of citationMatches) {
              const sourceIndex =
                parseInt(match.match(/\[S(\d+)\]/)?.[1] || "0") - 1;
              if (sourceIndex >= 0 && sourceIndex < sources.length) {
                sourceIds.push(sources[sourceIndex].id);
              }
            }
          }

          // 어시스턴트 메시지를 데이터베이스에 저장
          const { error: assistantMessageError } = await db
            .from("messages")
            .insert({
              notebook_id: notebookId,
              role: "assistant",
              content: assistantMessage,
              source_ids: sourceIds,
            });

          if (assistantMessageError) {
            console.error(
              "Error saving assistant message:",
              assistantMessageError
            );
          }

          // 완료 신호 전송
          const doneData = JSON.stringify({
            type: "done",
            message: assistantMessage,
            sourceIds: sourceIds,
          });
          controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));
        } catch (error) {
          console.error("Streaming error:", error);
          const errorData = JSON.stringify({
            type: "error",
            error: "Streaming failed",
          });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "x-prompt-version": PROMPT_VERSION,
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);

    // 에러 ID 생성 (로깅용)
    const errorId = `chat_${Date.now()}_${Math.random()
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
