"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { Database } from "@/types/supabase";

type Source = Database["notebook"]["Tables"]["sources"]["Row"];

interface SourceActionsDropdownProps {
  source: Source;
  onEdit: (source: Source) => void;
  onDelete: (source: Source) => void;
}

export function SourceActionsDropdown({
  source,
  onEdit,
  onDelete,
}: SourceActionsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<"left" | "right">(
    "right"
  );
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // 드롭다운 위치 계산
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setButtonRect(rect);

      const viewportWidth = window.innerWidth;
      const dropdownWidth = 128; // w-32 = 128px

      // 버튼 오른쪽에 공간이 충분한지 확인
      const spaceOnRight = viewportWidth - rect.right;
      const spaceOnLeft = rect.left;

      if (spaceOnRight < dropdownWidth && spaceOnLeft > dropdownWidth) {
        setDropdownPosition("left");
      } else {
        setDropdownPosition("right");
      }
    }
  }, [isOpen]);

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleEdit = () => {
    onEdit(source);
    setIsOpen(false);
  };

  const handleDelete = () => {
    onDelete(source);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        ref={buttonRef}
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 h-8 w-8 p-0"
        aria-label="Source actions"
      >
        ⋮
      </Button>

      {isOpen && buttonRect && (
        <div
          className="fixed z-50 w-32 bg-white border border-gray-200 rounded-md shadow-lg sm:w-36"
          style={{
            top: buttonRect.bottom + 8,
            left:
              dropdownPosition === "left"
                ? buttonRect.right - 128
                : buttonRect.left,
          }}
        >
          <div className="py-1">
            <button
              onClick={handleEdit}
              className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
            >
              <span className="text-base">🖊️</span>
              <span className="hidden sm:inline">수정</span>
            </button>
            <button
              onClick={handleDelete}
              className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
            >
              <span className="text-base">❌</span>
              <span className="hidden sm:inline">삭제</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
