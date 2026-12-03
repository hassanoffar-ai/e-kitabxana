"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { AiAssistantWidget } from "./assistant/ai-assistant-widget";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, isStaff, isLoading } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isDedicatedPage =
    pathname === "/" ||
    pathname === "/register" ||
    pathname === "/admin" ||
    pathname === "/admin/login" ||
    pathname?.startsWith("/admin/") ||
    pathname === "/portal" ||
    pathname?.startsWith("/portal/") ||
    pathname === "/reader" ||
    pathname?.startsWith("/reader/") ||
    pathname?.startsWith("/auth");

  const isAuthStaff =
    Boolean(user) &&
    (isStaff || role === "admin" || role === "librarian" || role === "readonly");

  useEffect(() => {
    if (!isDedicatedPage && !isLoading) {
      if (!isAuthStaff) {
        router.replace(`/admin?redirect=${encodeURIComponent(pathname || "/dashboard")}`);
      }
    }
  }, [isAuthStaff, isLoading, isDedicatedPage, pathname, router]);

  if (isDedicatedPage) {
    return (
      <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] antialiased">
        {children}
      </div>
    );
  }

  if (isLoading || !isAuthStaff) {
    return (
      <div className="min-h-screen bg-[#F7F4FC] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-9 h-9 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin mb-4" />
        <h3 className="font-display text-sm font-bold text-[#21172D]">
          E-KİTABXANA • İcazələr yoxlanılır
        </h3>
        <p className="text-xs text-[#756B82] mt-1">
          İdarəetmə panelinə yönləndirilirsiniz...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4FC] flex text-[#21172D] antialiased print:bg-white print:min-h-0">
      {/* Sidebar Navigation */}
      <div className="print:hidden">
        <Sidebar
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
        />
      </div>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "lg:pl-20" : "lg:pl-64"
        } print:pl-0`}
      >
        {/* Top Navigation Bar */}
        <div className="print:hidden">
          <Topbar onToggleMobileSidebar={() => setIsMobileOpen(true)} />
        </div>

        {/* Page Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto print:p-0 print:max-w-none print:w-full">
          {children}
        </main>
      </div>

      {/* E-KİTABXANA Fond Köməkçisi */}
      <AiAssistantWidget portal="admin" />
    </div>
  );
}
