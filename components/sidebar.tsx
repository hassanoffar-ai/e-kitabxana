"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { BrandLogo } from "./brand-logo";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Search,
  BookmarkCheck,
  ClipboardCheck,
  Laptop,
  X,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const navItems: NavItem[] = [
  {
    label: "İdarəetmə paneli",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Kitab fondu",
    href: "/kitablar",
    icon: BookOpen,
  },
  {
    label: "Nüsxələr",
    href: "/nusxeler",
    icon: Layers,
  },
  {
    label: "İnventarlaşdırma",
    href: "/inventar",
    icon: ClipboardCheck,
  },
  {
    label: "Elektron kataloq",
    href: "/kataloq",
    icon: Search,
  },
  {
    label: "E-Kitabxana",
    href: "/e-kitabxana",
    icon: Laptop,
  },
  {
    label: "Oxucular",
    href: "/oxucular",
    icon: Users,
  },
  {
    label: "Kitab verilməsi",
    href: "/verilme",
    icon: ArrowUpRight,
  },
  {
    label: "Kitab qaytarılması",
    href: "/qaytarilma",
    icon: ArrowDownLeft,
  },
  {
    label: "Rezervasiyalar",
    href: "/rezervasiyalar",
    icon: BookmarkCheck,
  },
  {
    label: "Hesabatlar",
    href: "/hesabatlar",
    icon: BarChart3,
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export function Sidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}: SidebarProps) {
  const pathname = usePathname();
  const { role } = useAuth();
  const isStaff = role === "admin" || role === "librarian" || role === "readonly";

  if (!isStaff) {
    return null;
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#24123F]/75 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Deep Purple Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-[#24123F] border-r border-[#38205C] transition-all duration-300 ease-in-out ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"} w-64 select-none`}
      >
        {/* Sidebar Header / Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#38205C]">
          <Link
            href="/dashboard"
            className="flex items-center overflow-hidden focus:outline-none"
          >
            <BrandLogo
              variant="light"
              size="sm"
              showMarkOnly={isCollapsed && !isMobileOpen}
              subtitle={isCollapsed && !isMobileOpen ? undefined : "İdarəetmə Paneli"}
            />
          </Link>

          <button
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-1.5 text-[#D8C9EF] hover:text-[#FFFFFF] hover:bg-[#38205C] transition-colors"
            aria-label="Menyunu bağla"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Separate Institution Label */}
        {(!isCollapsed || isMobileOpen) && (
          <div className="px-4 py-2.5 bg-[#38205C]/50 border-b border-[#38205C] text-[10px] font-medium text-[#D8C9EF] leading-snug">
            Lənkəran Dövlət Peşə Təhsil Mərkəzi
          </div>
        )}

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1.5">
          <div className="px-2.5 pb-1.5">
            {!isCollapsed || isMobileOpen ? (
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A88BD7]">
                Əsas Bölmələr
              </span>
            ) : (
              <div className="h-px bg-[#38205C] my-2" />
            )}
          </div>

          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  title={isCollapsed ? item.label : undefined}
                  className={`group relative flex items-center gap-3 px-3 py-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-[#38205C] text-[#FFFFFF] border-l-2 border-[#D8C9EF]"
                      : "text-[#D8C9EF]/80 hover:text-[#FFFFFF] hover:bg-[#38205C]/60 border-l-2 border-transparent"
                  } ${isCollapsed && !isMobileOpen ? "justify-center px-0 border-l-0" : ""}`}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive ? "text-[#D8C9EF]" : "text-[#A88BD7] group-hover:text-[#FFFFFF]"
                    }`}
                  />

                  {(!isCollapsed || isMobileOpen) && (
                    <span className="truncate">{item.label}</span>
                  )}

                  {isCollapsed && !isMobileOpen && (
                    <div className="absolute left-full ml-3 px-2.5 py-1 bg-[#24123F] text-[#FFFFFF] text-xs font-semibold shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-[#59358C]">
                      {item.label}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Collapse Toggle */}
        <div className="p-3 border-t border-[#38205C]">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex w-full items-center justify-center gap-2 px-3 py-2 text-[#D8C9EF] hover:text-[#FFFFFF] hover:bg-[#38205C] transition-colors text-xs font-medium"
            title={isCollapsed ? "Menyunu genişləndir" : "Menyunu yığcamlaşdır"}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Yığcam görünüş</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
