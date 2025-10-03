"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sourceIds?: string[];
  isStreaming?: boolean;
}

interface ChatUIProps {
  notebookId: string;
  sourcesCount: number;
  onSourceHighlight: (sourceId: string) => void;
}

export function ChatUI({
  notebookId,
  sourcesCount,
  onSourceHighlight,
}: ChatUIProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDisabled, setIsDisabled] = useState(sourcesCount < 1);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const { session } = useAuth();

  // 소스 개수 변경 시 입력 비활성화 상태 업데이트
  useEffect(() => {
    setIsDisabled(sourcesCount < 1);
  }, [sourcesCount]);

  // 메시지 목록 스크롤
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // [S#] 패턴을 클릭 가능한 버튼으로 변환
  const renderMessageContent = (content: string, sourceIds?: string[]) => {
    const parts = content.split(/(\[S\d+\])/g);

    return parts.map((part, index) => {
      const citationMatch = part.match(/\[S(\d+)\]/);
      if (citationMatch) {
        const sourceIndex = parseInt(citationMatch[1]) - 1;
        const sourceId = sourceIds?.[sourceIndex];

        return (
          <button
            key={index}
            className="inline-block mx-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm hover:bg-blue-200 transition-colors"
            onClick={() => {
              if (sourceId) {
                onSourceHighlight(sourceId);
              }
            }}
            aria-label={`인용 소스 ${citationMatch[1]} 클릭하여 하이라이트`}
          >
            {part}
          </button>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // 메시지 전송
  const handleSendMessage = async () => {
    if (!input.trim() || isDisabled || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // 어시스턴트 메시지 플레이스홀더
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    setMessages((prev) => [...prev, assistantMessage]);

    try {
      // 이전 요청 취소
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      if (!session?.access_token) {
        throw new Error("No authentication token available");
      }

      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          notebookId,
          message: userMessage.content,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to send message");
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.substring(6));

              if (data.type === "content") {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessage.id
                      ? { ...msg, content: msg.content + data.content }
                      : msg
                  )
                );
              } else if (data.type === "done") {
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessage.id
                      ? {
                          ...msg,
                          content: data.message,
                          sourceIds: data.sourceIds,
                          isStreaming: false,
                        }
                      : msg
                  )
                );
              } else if (data.type === "error") {
                throw new Error(data.error);
              }
            } catch (parseError) {
              console.error("Error parsing SSE data:", parseError);
            }
          }
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);

      // 에러 메시지 표시
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessage.id
            ? {
                ...msg,
                content: `오류가 발생했습니다: ${
                  error instanceof Error ? error.message : "알 수 없는 오류"
                }`,
                isStreaming: false,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Enter 키 처리
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 단일 소스 모드 확인
  const isSingleSource = sourcesCount === 1;

  return (
    <div className="flex flex-col h-full">
      {/* 단일 소스 배지 */}
      {isSingleSource && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex-shrink-0">
          <div className="flex items-center">
            <span className="text-blue-800 text-sm font-medium">
              단일 소스 질문-답변 — 더 많은 소스를 추가하면 더 풍부한 답변을
              받을 수 있습니다
            </span>
          </div>
        </div>
      )}

      {/* 메시지 목록 */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-0">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>소스에 대해 질문해보세요</p>
          </div>
        ) : (
          messages.map((message) => (
            <Card
              key={message.id}
              className={`p-4 ${
                message.role === "user"
                  ? "ml-8 bg-primary text-primary-foreground"
                  : "mr-8 bg-muted"
              }`}
            >
              <div className="whitespace-pre-wrap">
                {renderMessageContent(message.content, message.sourceIds)}
                {message.isStreaming && (
                  <span className="inline-block w-2 h-4 bg-current animate-pulse ml-1" />
                )}
              </div>
            </Card>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 입력 영역 */}
      <div className="space-y-2 flex-shrink-0">
        {isDisabled ? (
          <div className="p-4 bg-muted border border-dashed rounded-lg text-center text-muted-foreground">
            <p className="text-sm">
              채팅을 시작하려면 최소 1개의 소스가 필요합니다
            </p>
          </div>
        ) : (
          <div className="flex space-x-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="소스에 대해 질문하세요..."
              className="flex-1 min-h-[60px] p-3 border border-gray-300 rounded-lg resize-none"
              disabled={isLoading}
              aria-label="메시지 입력"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!input.trim() || isLoading || isDisabled}
              data-testid="send-message"
              aria-label="메시지 전송"
            >
              {isLoading ? "전송 중..." : "전송"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
