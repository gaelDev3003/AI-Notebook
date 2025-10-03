"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { Database } from "@/types/supabase";
import { formatDistanceToNow } from "date-fns";
import { EditSourceModal } from "@/components/EditSourceModal";
import { SourceActionsDropdown } from "@/components/SourceActionsDropdown";
import { Button } from "@/components/ui/button";

type Source = Database["notebook"]["Tables"]["sources"]["Row"];

interface SourcesListProps {
  notebookId: string;
  refreshKey: number; // Prop to trigger re-fetch
  highlightedSourceId?: string; // 하이라이트할 소스 ID
  onRefresh?: () => void; // 새로고침 콜백
}

export function SourcesList({
  notebookId,
  refreshKey,
  highlightedSourceId,
  onRefresh,
}: SourcesListProps) {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<Source | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { session } = useAuth();
  const sourceRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    const fetchSources = async () => {
      if (!session?.access_token) {
        setError("Authentication required to fetch sources.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          `/api/sources?notebook_id=${notebookId}&limit=20`,
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch sources");
        }

        const data: Source[] = await response.json();
        setSources(data);
      } catch (err) {
        console.error("Error fetching sources:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchSources();
  }, [notebookId, session?.access_token, refreshKey]); // Depend on refreshKey

  // 하이라이트 소스 처리
  useEffect(() => {
    if (highlightedSourceId) {
      setHighlightedId(highlightedSourceId);

      // 해당 소스로 스크롤
      const sourceElement = sourceRefs.current[highlightedSourceId];
      if (sourceElement) {
        sourceElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }

      // 2초 후 하이라이트 제거
      const timer = setTimeout(() => {
        setHighlightedId(null);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [highlightedSourceId]);

  const handleEditSource = (source: Source) => {
    setEditingSource(source);
    setIsEditModalOpen(true);
  };

  const handleDeleteSource = (source: Source) => {
    if (confirm("정말로 이 소스를 삭제하시겠습니까?")) {
      deleteSource(source);
    }
  };

  const deleteSource = async (source: Source) => {
    if (!session?.access_token) return;

    try {
      const response = await fetch(`/api/sources/${source.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete source");
      }

      // 소스 목록 새로고침
      if (onRefresh) {
        onRefresh();
      }
    } catch (err) {
      console.error("Error deleting source:", err);
      alert(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handleEditSuccess = () => {
    // 소스 목록 새로고침
    if (onRefresh) {
      onRefresh();
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading sources...</div>;
  }

  if (error) {
    return <div className="text-center py-4 text-red-500">Error: {error}</div>;
  }

  if (sources.length === 0) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        No sources added yet.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3" aria-live="polite">
        {sources.map((source) => (
          <div
            key={source.id}
            ref={(el) => {
              sourceRefs.current[source.id] = el;
            }}
            className={`border rounded-lg p-3 text-sm hover:bg-muted/50 transition-all duration-300 group ${
              highlightedId === source.id
                ? "ring-2 ring-blue-500 bg-blue-50 shadow-lg scale-105"
                : ""
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium truncate">
                  {source.title || source.url}
                </h4>
                <p className="text-muted-foreground text-xs mt-1">
                  Added{" "}
                  {source.created_at &&
                    formatDistanceToNow(new Date(source.created_at), {
                      addSuffix: true,
                    })}
                </p>
                {/* TODO: Add cached badge when API returns it */}
              </div>
              <SourceActionsDropdown
                source={source}
                onEdit={handleEditSource}
                onDelete={handleDeleteSource}
              />
            </div>
          </div>
        ))}
      </div>

      <EditSourceModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingSource(null);
        }}
        source={editingSource}
        onSuccess={handleEditSuccess}
      />
    </>
  );
}
