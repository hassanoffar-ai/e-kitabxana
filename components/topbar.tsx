"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Menu,
  Building2,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Database,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { checkBackendHealth } from "@/services/sync-service";
import { emitDataUpdated } from "@/services/api-client";
import { MigrationSyncModal } from "@/components/system/migration-sync-modal";

interface TopbarProps {
  onToggleMobileSidebar: () => void;
}

export function Topbar({ onToggleMobileSidebar }: TopbarProps) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const { user, profile, role, isAdmin, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [isServerOnline, setIsServerOnline] = useState(true);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    let active = true;
    const verifyHealth = async () => {
      const res = await checkBackendHealth();
      if (active) {
        setIsServerOnline(res.online);
      }
    };

    verifyHealth();
    const interval = setInterval(verifyHealth, 30000);

    const handleOnline = () => {
      verifyHealth().then(() => emitDataUpdated());
    };
    const handleOffline = () => setIsServerOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const roleTitle =
    role === "admin"
      ? "Administrator"
      : role === "librarian"
      ? "Kitabxanaçı"
      : role === "readonly"
      ? "Yalnız Oxu"
      : profile?.category || "İstifadəçi";

  const displayName =
    profile && (profile.firstName || profile.lastName)
      ? `${profile.firstName} ${profile.lastName}`.trim()
      : roleTitle;

  const userEmail = profile?.email || user?.email || "";

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchValue.trim()) {
      router.push(`/kataloq?q=${encodeURIComponent(searchValue.trim())}`);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E9E1F1] px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left side: Mobile Toggle + Global Search */}
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <button
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 text-[#24123F] hover:bg-[#F7F4FC] border border-[#E9E1F1] transition-colors focus:outline-none"
            aria-label="Menyunu aç"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#756B82]">
              <Search className="w-4 h-4" />
            </div>
            <input
              ref={searchRef}
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Axtarış: Kitab adı, müəllif və ya ISBN..."
              className="w-full pl-10 pr-12 py-2 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
            />
            <div className="hidden sm:flex absolute inset-y-0 right-0 pr-2.5 items-center pointer-events-none">
              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-[#756B82] bg-[#FFFFFF] border border-[#E9E1F1]">
                ⌘K
              </kbd>
            </div>
          </div>
        </div>

        {/* Right side: Institution badge + Status indicator + Profile */}
        <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D]">
            <Building2 className="w-4 h-4 text-[#59358C] flex-shrink-0" />
            <span className="text-xs font-semibold tracking-tight whitespace-nowrap">
              Lənkəran Dövlət Peşə Təhsil Mərkəzi
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            title="Server və sinxronizasiya vəziyyətinə bax"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border transition-colors ${
              isServerOnline
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {isServerOnline && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  isServerOnline ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
            </span>
            <span className="hidden xs:inline text-[11px]">
              {isServerOnline ? "Onlayn" : "Oflayn"}
            </span>
          </button>

          <div className="relative pl-1 sm:pl-2 border-l border-[#E9E1F1]">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 p-1 sm:p-1.5 hover:bg-[#F7F4FC] transition-colors focus:outline-none group"
            >
              <div className="w-8 h-8 bg-[#24123F] text-[#FFFFFF] flex items-center justify-center font-bold text-xs border border-[#59358C]">
                {getInitials(displayName)}
              </div>
              <div className="hidden xl:flex flex-col text-left">
                <span className="text-xs font-bold text-[#21172D] leading-tight">
                  {displayName}
                </span>
                <span className="text-[10px] text-[#59358C] font-semibold leading-tight">
                  {roleTitle}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#756B82] hidden xl:block group-hover:text-[#24123F] transition-colors" />
            </button>

            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-60 bg-[#FFFFFF] shadow-xl border border-[#E9E1F1] p-2 z-50 animate-soft-scale">
                  <div className="p-2.5 border-b border-[#E9E1F1]">
                    <p className="text-xs font-bold text-[#21172D] truncate">{displayName}</p>
                    {userEmail && <p className="text-[11px] text-[#756B82] truncate">{userEmail}</p>}
                    <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 text-[10px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                      <ShieldCheck className="w-3 h-3 text-[#7651B5]" />
                      <span>{roleTitle}</span>
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      setIsSyncModalOpen(true);
                    }}
                    className="w-full mt-1.5 flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#21172D] hover:bg-[#F7F4FC] transition-colors text-left"
                  >
                    <Database className="w-3.5 h-3.5 text-[#59358C]" />
                    <span>{isAdmin ? "Sinxronizasiya və Miqrasiya" : "Server Vəziyyəti"}</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      logout();
                    }}
                    className="w-full mt-1 flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Çıxış et</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <MigrationSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        isAdmin={isAdmin}
      />
    </>
  );
}
