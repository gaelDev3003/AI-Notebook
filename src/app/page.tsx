"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { AuthForm } from "@/components/AuthForm";
import { useRouter } from "next/navigation";
import { Navigation } from "@/components/Navigation";
import { NotebookActionsDropdown } from "@/components/NotebookActionsDropdown";
import { EditNotebookModal } from "@/components/EditNotebookModal";
import type { Database } from "@/types/supabase";

type Notebook = Database["notebook"]["Tables"]["notebooks"]["Row"];

export default function Home() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [notebooksLoading, setNotebooksLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingNotebook, setEditingNotebook] = useState<Notebook | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { user, session, loading } = useAuth();
  const router = useRouter();

  // 노트북 목록 조회
  const fetchNotebooks = async () => {
    if (!user || !session) return;

    try {
      setNotebooksLoading(true);

      const response = await fetch("/api/notebooks", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch notebooks");
      }

      const data = await response.json();
      setNotebooks(data);
    } catch (error) {
      console.error("Error fetching notebooks:", error);
    } finally {
      setNotebooksLoading(false);
    }
  };

  // 새 노트북 생성
  const createNotebook = async () => {
    if (!user || !session) return;

    try {
      setCreating(true);

      const response = await fetch("/api/notebooks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title: "New Notebook",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create notebook");
      }

      const data = await response.json();
      // 생성 후 해당 노트북 페이지로 리다이렉트
      router.push(`/n/${data.id}`);
    } catch (error) {
      console.error("Error creating notebook:", error);
    } finally {
      setCreating(false);
    }
  };

  // 노트북 편집 핸들러
  const handleEditNotebook = (notebook: Notebook) => {
    setEditingNotebook(notebook);
    setIsEditModalOpen(true);
  };

  // 노트북 삭제 핸들러
  const handleDeleteNotebook = async (notebook: Notebook) => {
    if (!session?.access_token) return;

    if (!confirm(`"${notebook.title}" 노트북을 삭제하시겠습니까?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/notebooks/${notebook.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete notebook");
      }

      // 목록에서 제거
      setNotebooks((prev) => prev.filter((n) => n.id !== notebook.id));
    } catch (error) {
      console.error("Error deleting notebook:", error);
      alert("노트북 삭제에 실패했습니다.");
    }
  };

  useEffect(() => {
    if (user && session) {
      fetchNotebooks();
    }
  }, [user, session]);

  if (loading) {
    return (
      <main className="flex h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Loading...</h1>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex h-screen items-center justify-center p-4 sm:p-8 lg:p-24">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">AI Notebook</h1>
            <p className="text-muted-foreground">Sign in to get started</p>
          </div>
          <AuthForm />
        </div>
      </main>
    );
  }

  if (notebooksLoading) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navigation />
        <div className="flex-1 overflow-y-auto">
          <div className="container mx-auto p-4 sm:p-6">
            <h1 className="text-2xl sm:text-3xl font-bold mb-6">
              My Notebooks
            </h1>
            <div className="text-center">
              <p>Loading notebooks...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navigation />
      <div className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
            <h1 className="text-2xl sm:text-3xl font-bold">My Notebooks</h1>
            <Button
              onClick={createNotebook}
              disabled={creating}
              data-testid="new-notebook-btn"
              className="w-full sm:w-auto"
            >
              {creating ? "Creating..." : "New Notebook"}
            </Button>
          </div>

          <div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            data-testid="notebooks-list"
          >
            {notebooks.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <p className="text-muted-foreground mb-4">No notebooks yet</p>
                <Button
                  onClick={createNotebook}
                  disabled={creating}
                  data-testid="new-notebook-btn"
                >
                  {creating ? "Creating..." : "Create your first notebook"}
                </Button>
              </div>
            ) : (
              notebooks.map((notebook) => (
                <div
                  key={notebook.id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer group relative"
                  onClick={(e) => {
                    // 드롭다운 버튼 클릭이 아닌 경우에만 페이지 이동
                    if (
                      !(e.target as HTMLElement).closest(
                        '[aria-label="Notebook actions"]'
                      )
                    ) {
                      router.push(`/n/${notebook.id}`);
                    }
                  }}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold flex-1 truncate pr-2">
                      {notebook.title}
                    </h3>
                    <NotebookActionsDropdown
                      notebook={notebook}
                      onEdit={handleEditNotebook}
                      onDelete={handleDeleteNotebook}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Created{" "}
                    {new Date(notebook.created_at || "").toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <EditNotebookModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingNotebook(null);
        }}
        notebook={editingNotebook}
        onSuccess={() => {
          fetchNotebooks(); // 목록 새로고침
        }}
      />
    </div>
  );
}
