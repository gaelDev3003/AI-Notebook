"use client";

import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";

export function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  if (!user) {
    return null;
  }

  const isActive = (path: string) => {
    return pathname === path;
  };

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* 로고 및 홈 링크 */}
          <div className="flex items-center min-w-0 flex-1">
            <Link
              href="/"
              className="text-lg sm:text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors truncate"
            >
              AI Notebook
            </Link>
          </div>

          {/* 네비게이션 메뉴 */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Button
              variant={isActive("/") ? "default" : "ghost"}
              onClick={() => router.push("/")}
              className="text-xs sm:text-sm px-2 sm:px-3"
            >
              Home
            </Button>
          </div>

          {/* 사용자 정보 및 로그아웃 */}
          <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
            <span className="text-xs sm:text-sm text-gray-600 truncate hidden sm:block">
              {user.email}
            </span>
            <Button
              variant="outline"
              onClick={signOut}
              className="text-xs sm:text-sm px-2 sm:px-3"
            >
              <span className="hidden sm:inline">Sign Out</span>
              <span className="sm:hidden">Out</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
