"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";

interface StudioResult {
  id: string;
  notebook_id: string;
  debate_content: string | null;
  quiz_content: string | null;
  created_at: string;
  updated_at: string;
}

interface StudioUIProps {
  notebookId: string;
  onSourceHighlight?: (sourceId: string) => void;
}

export function StudioUI({ notebookId, onSourceHighlight }: StudioUIProps) {
  const [studioResults, setStudioResults] = useState<StudioResult | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFeature, setSelectedFeature] = useState<
    "debate" | "quiz" | null
  >(null);
  const [featureResult, setFeatureResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sources, setSources] = useState<Array<{ id: string; title: string }>>(
    []
  );

  // 소스 목록 로드
  const loadSources = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(`/api/sources?notebookId=${notebookId}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSources(data);
      }
    } catch (err) {
      console.error("Error loading sources:", err);
    }
  };

  // 소스 인용 클릭 핸들러
  const handleCitationClick = (citation: string) => {
    const match = citation.match(/\[S(\d+)\]/);
    if (match && onSourceHighlight && sources.length > 0) {
      const sourceNumber = parseInt(match[1]);
      const sourceIndex = sourceNumber - 1; // 1-based to 0-based

      if (sourceIndex >= 0 && sourceIndex < sources.length) {
        const sourceId = sources[sourceIndex].id;
        onSourceHighlight(sourceId);
      }
    }
  };

  // 문단별로 렌더링하는 함수
  const renderParagraphs = (text: string) => {
    return text.split("\n\n").map((paragraph, index) => {
      if (paragraph.trim() === "") return null;

      // 인용 링크 처리 - React 컴포넌트로 렌더링
      const parts = paragraph.split(/(\[S\d+\])/g);

      return (
        <p key={index} className="mb-3 text-sm leading-relaxed">
          {parts.map((part, partIndex) => {
            const citationMatch = part.match(/\[S(\d+)\]/);
            if (citationMatch) {
              return (
                <button
                  key={partIndex}
                  className="text-blue-600 cursor-pointer hover:underline bg-transparent border-none p-0 font-inherit"
                  onClick={() => handleCitationClick(part)}
                  aria-label={`인용 소스 ${citationMatch[1]} 클릭하여 하이라이트`}
                >
                  {part}
                </button>
              );
            }
            return <span key={partIndex}>{part}</span>;
          })}
        </p>
      );
    });
  };

  // Studio 결과 로드
  const loadStudioResults = async () => {
    try {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("No session found");
      }

      const response = await fetch(
        `/api/studio/results?notebookId=${notebookId}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch studio results");
      }

      const data = await response.json();
      setStudioResults(data.results);
    } catch (err) {
      console.error("Error loading studio results:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load studio results"
      );
    } finally {
      setLoading(false);
    }
  };

  // 가상 토론 생성
  const createDebate = async () => {
    try {
      setIsCreating(true);
      setError(null);
      setSelectedFeature("debate");

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("No session found");
      }

      const response = await fetch("/api/studio/debate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          notebookId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create debate");
      }

      const data = await response.json();
      setFeatureResult(data.content);

      // 결과 로드하여 UI 업데이트
      await loadStudioResults();
    } catch (err) {
      console.error("Error creating debate:", err);
      setError(err instanceof Error ? err.message : "Failed to create debate");
    } finally {
      setIsCreating(false);
    }
  };

  // 퀴즈 생성
  const createQuiz = async () => {
    try {
      setIsCreating(true);
      setError(null);
      setSelectedFeature("quiz");

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("No session found");
      }

      const response = await fetch("/api/studio/quiz", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          notebookId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create quiz");
      }

      const data = await response.json();
      setFeatureResult(data.content);

      // 결과 로드하여 UI 업데이트
      await loadStudioResults();
    } catch (err) {
      console.error("Error creating quiz:", err);
      setError(err instanceof Error ? err.message : "Failed to create quiz");
    } finally {
      setIsCreating(false);
    }
  };

  // 기존 결과 보기
  const viewExistingResult = (type: "debate" | "quiz") => {
    if (!studioResults) return;

    const content =
      type === "debate"
        ? studioResults.debate_content
        : studioResults.quiz_content;
    if (content) {
      setSelectedFeature(type);
      setFeatureResult(content);
    }
  };

  // 컴포넌트 마운트 시 결과 로드
  useEffect(() => {
    loadStudioResults();
    loadSources();
  }, [notebookId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold" id="studio-heading">
            Studio
          </h2>
        </div>
        <Card className="p-4">
          <div className="flex items-center justify-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span className="text-sm text-muted-foreground">로딩 중...</span>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="space-y-4 flex-1 overflow-y-auto">
        {/* 기능 선택 버튼들 */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Button
            onClick={createDebate}
            disabled={isCreating}
            className="h-20 flex flex-col items-center justify-center space-y-2 bg-purple-50 hover:bg-purple-100 border-purple-200"
            variant="outline"
          >
            <div className="text-2xl">
              🎙️ <span className="text-sm font-medium"> 가상 토론 </span>{" "}
            </div>

            <div className="text-xs text-gray-500">AI 담화자들의 토론</div>
          </Button>

          <Button
            onClick={createQuiz}
            disabled={isCreating}
            className="h-20 flex flex-col items-center justify-center space-y-2 bg-blue-50 hover:bg-blue-100 border-blue-200"
            variant="outline"
          >
            <div className="text-2xl">
              ❓ <span className="text-sm font-medium"> 퀴즈 </span>
            </div>
            <div className="text-xs text-gray-500">학습 내용 확인</div>
          </Button>
        </div>

        {/* 기존 결과 리스트 */}
        {studioResults &&
          (studioResults.debate_content || studioResults.quiz_content) && (
            <Card className="p-4">
              <h3 className="font-medium text-lg mb-4">이전 결과</h3>
              <div className="space-y-2">
                {studioResults.debate_content && (
                  <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">🎙️</div>
                      <div>
                        <div className="font-medium">가상 토론</div>
                        <div className="text-sm text-gray-500">
                          {new Date(
                            studioResults.updated_at
                          ).toLocaleDateString("ko-KR")}
                        </div>
                      </div>
                    </div>
                    <Button
                      onClick={() => viewExistingResult("debate")}
                      size="sm"
                      variant="outline"
                    >
                      보기
                    </Button>
                  </div>
                )}

                {studioResults.quiz_content && (
                  <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">❓</div>
                      <div>
                        <div className="font-medium">퀴즈</div>
                        <div className="text-sm text-gray-500">
                          {new Date(
                            studioResults.updated_at
                          ).toLocaleDateString("ko-KR")}
                        </div>
                      </div>
                    </div>
                    <Button
                      onClick={() => viewExistingResult("quiz")}
                      size="sm"
                      variant="outline"
                    >
                      보기
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}

        {error && (
          <Card className="p-4 border-red-200 bg-red-50">
            <p className="text-sm text-red-600">{error}</p>
          </Card>
        )}

        {/* 로딩 상태 */}
        {isCreating && (
          <Card className="p-4">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
              <span className="text-sm text-muted-foreground">
                {selectedFeature === "debate"
                  ? "가상 토론을 생성하고 있습니다..."
                  : selectedFeature === "quiz"
                  ? "퀴즈를 생성하고 있습니다..."
                  : "처리 중..."}
              </span>
            </div>
          </Card>
        )}

        {/* 결과 표시 */}
        {featureResult && selectedFeature && (
          <Card className="p-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-lg">
                {selectedFeature === "debate" ? "🎙️ 가상 토론" : "❓ 퀴즈"}
              </h3>
              <Button
                onClick={() => {
                  setFeatureResult(null);
                  setSelectedFeature(null);
                }}
                size="sm"
                variant="outline"
              >
                닫기
              </Button>
            </div>
            <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto pr-2">
              {renderParagraphs(featureResult)}
            </div>
          </Card>
        )}

        {!selectedFeature && !isCreating && !error && !studioResults && (
          <Card className="p-4">
            <p className="text-sm text-muted-foreground">
              위의 기능 버튼을 클릭하여 원하는 콘텐츠를 생성하세요.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
