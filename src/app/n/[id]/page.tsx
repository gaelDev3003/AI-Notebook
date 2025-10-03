"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { SourcesList } from "@/components/SourcesList";
import { AddSourceModal } from "@/components/AddSourceModal";
import { ChatUI } from "@/components/ChatUI";
import { StudioUI } from "@/components/StudioUI";
import { Button } from "@/components/ui/button";
import { Navigation } from "@/components/Navigation";

interface NotebookPageProps {
  params: {
    id: string;
  };
}

type Notebook = Database["notebook"]["Tables"]["notebooks"]["Row"];

export default function NotebookPage({ params }: NotebookPageProps) {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddSourceModalOpen, setIsAddSourceModalOpen] = useState(false);
  const [refreshSources, setRefreshSources] = useState(0); // State to trigger source list refresh
  const [sourcesCount, setSourcesCount] = useState(0); // 소스 개수 상태
  const [highlightedSourceId, setHighlightedSourceId] = useState<
    string | undefined
  >(); // 하이라이트할 소스 ID
  const [activeTab, setActiveTab] = useState<"sources" | "chat" | "studio">(
    "chat"
  ); // 탭 상태
  const { user } = useAuth();
  const router = useRouter();

  // 노트북 정보 조회 및 권한 확인
  const fetchNotebook = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("No session found");
      }

      // API를 통해 노트북 정보 조회 (사용자 토큰 포함)
      const response = await fetch(`/api/notebooks/${params.id}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          setError("Notebook not found");
        } else if (response.status === 403) {
          setError("Access denied");
        } else {
          setError("Failed to load notebook");
        }
        return;
      }

      const notebookData = await response.json();

      setNotebook(notebookData);

      // 소스 개수 조회
      const sourcesResponse = await fetch(
        `/api/sources?notebook_id=${params.id}&limit=20`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (sourcesResponse.ok) {
        const sourcesData = await sourcesResponse.json();
        setSourcesCount(sourcesData.length);
      }
    } catch (error) {
      console.error("Error fetching notebook:", error);
      setError("Failed to load notebook");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotebook();
  }, [user, params.id]);

  if (loading) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navigation />
        <div className="flex-1 flex overflow-hidden">
          {/* Sources Column Skeleton */}
          <div
            className="w-1/4 border-r bg-muted/50 flex flex-col"
            data-testid="layout-sources"
            aria-label="Sources panel"
          >
            <div className="p-4 border-b bg-white flex-shrink-0">
              <div className="h-6 bg-muted rounded animate-pulse"></div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse"></div>
                <div className="h-16 bg-muted rounded animate-pulse"></div>
              </div>
            </div>
          </div>

          {/* Chat Column Skeleton */}
          <div
            className="w-1/2 border-r flex flex-col"
            data-testid="layout-chat"
            aria-label="Chat panel"
          >
            <div className="p-4 border-b bg-white flex-shrink-0">
              <div className="h-6 bg-muted rounded animate-pulse"></div>
            </div>
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="h-8 bg-muted rounded w-48 animate-pulse"></div>
            </div>
          </div>

          {/* Studio Column Skeleton */}
          <div
            className="w-1/4 bg-muted/50 flex flex-col"
            data-testid="layout-studio"
            aria-label="Studio panel"
          >
            <div className="p-4 border-b bg-white flex-shrink-0">
              <div className="h-6 bg-muted rounded animate-pulse"></div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse"></div>
                <div className="h-4 bg-muted rounded animate-pulse"></div>
                <div className="h-4 bg-muted rounded animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-muted-foreground mb-4">{error}</p>
            <button
              onClick={() => router.push("/notebooks")}
              className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
            >
              Back to Notebooks
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!notebook) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Notebook Not Found</h1>
            <button
              onClick={() => router.push("/notebooks")}
              className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
            >
              Back to Notebooks
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navigation />

      {/* 탭 네비게이션 (모바일/태블릿) */}
      <div className="lg:hidden border-b bg-white flex-shrink-0">
        <div className="flex">
          <button
            onClick={() => setActiveTab("sources")}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "sources"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            출처
          </button>
          <button
            onClick={() => setActiveTab("chat")}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "chat"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            채팅
          </button>
          <button
            onClick={() => setActiveTab("studio")}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "studio"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            스튜디오
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Sources Column - 데스크톱에서는 항상 표시, 모바일에서는 탭일 때만 */}
        <div
          className={`w-full lg:w-1/4 border-r bg-muted/50 flex flex-col ${
            activeTab === "sources" ? "block" : "hidden lg:flex"
          }`}
          data-testid="layout-sources"
          aria-label="Sources panel"
          role="complementary"
        >
          <div className="flex justify-between items-center p-4 border-b bg-white flex-shrink-0">
            <h2 className="font-semibold" id="sources-heading">
              Sources
            </h2>
            <Button
              size="sm"
              onClick={() => setIsAddSourceModalOpen(true)}
              data-testid="add-source"
            >
              Add Source
            </Button>
          </div>
          <div
            className="flex-1 overflow-y-auto p-4"
            aria-labelledby="sources-heading"
          >
            <SourcesList
              notebookId={params.id}
              refreshKey={refreshSources}
              highlightedSourceId={highlightedSourceId}
              onRefresh={() => setRefreshSources((prev) => prev + 1)}
            />
          </div>
        </div>

        {/* Chat Column - 데스크톱에서는 항상 표시, 모바일에서는 탭일 때만 */}
        <div
          className={`w-full lg:w-1/2 border-r flex flex-col ${
            activeTab === "chat" ? "block" : "hidden lg:flex"
          }`}
          data-testid="layout-chat"
          aria-label="Chat panel"
          role="main"
        >
          <div className="p-4 border-b bg-white flex-shrink-0">
            <h2 className="font-semibold" id="chat-heading">
              Chat
            </h2>
          </div>
          <div
            className="flex-1 overflow-y-auto p-4"
            aria-labelledby="chat-heading"
          >
            <ChatUI
              notebookId={params.id}
              sourcesCount={sourcesCount}
              onSourceHighlight={setHighlightedSourceId}
            />
          </div>
        </div>

        {/* Studio Column - 데스크톱에서는 항상 표시, 모바일에서는 탭일 때만 */}
        <div
          className={`w-full lg:w-1/4 bg-muted/50 flex flex-col ${
            activeTab === "studio" ? "block" : "hidden lg:flex"
          }`}
          data-testid="layout-studio"
          aria-label="Studio panel"
          role="complementary"
        >
          <div className="p-4 border-b bg-white flex-shrink-0">
            <h2 className="font-semibold" id="studio-heading">
              Studio
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <StudioUI
              notebookId={params.id}
              onSourceHighlight={setHighlightedSourceId}
            />
          </div>
        </div>

        <AddSourceModal
          isOpen={isAddSourceModalOpen}
          onClose={() => setIsAddSourceModalOpen(false)}
          notebookId={params.id}
          onSourceAdded={() => {
            setRefreshSources((prev) => prev + 1); // Trigger refresh
            setSourcesCount((prev) => prev + 1); // 소스 개수 증가
            setIsAddSourceModalOpen(false);
          }}
        />
      </div>
    </div>
  );
}
