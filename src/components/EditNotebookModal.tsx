"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Database } from "@/types/supabase";

type Notebook = Database["notebook"]["Tables"]["notebooks"]["Row"];

interface EditNotebookModalProps {
  isOpen: boolean;
  onClose: () => void;
  notebook: Notebook | null;
  onSuccess: () => void;
}

export function EditNotebookModal({
  isOpen,
  onClose,
  notebook,
  onSuccess,
}: EditNotebookModalProps) {
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { session } = useAuth();

  // 노트북이 변경될 때마다 폼 초기화
  useEffect(() => {
    if (notebook) {
      setTitle(notebook.title || "");
    } else {
      setTitle("");
    }
    setError(null);
  }, [notebook]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notebook || !session?.access_token) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/notebooks/${notebook.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update notebook");
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Error updating notebook:", err);
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>노트북 제목 수정</DialogTitle>
          <DialogDescription>
            노트북의 제목을 수정할 수 있습니다.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">제목</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="노트북 제목을 입력하세요"
              required
            />
          </div>
          {error && (
            <div className="text-sm text-red-500 bg-red-50 p-2 rounded">
              {error}
            </div>
          )}
          <DialogFooter className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              취소
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
