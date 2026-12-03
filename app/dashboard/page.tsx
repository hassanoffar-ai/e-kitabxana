"use client";

import React, { useState, useEffect } from "react";
import { Plus, RefreshCw } from "lucide-react";
import {
  getDashboardData,
  initialZeroDashboardData,
  DashboardData,
} from "@/services/dashboard-service";
import { createBook } from "@/services/books-service";
import { useAuth } from "@/lib/auth-context";
import { StatCards } from "@/components/dashboard/stat-cards";
import { TurnoverChart } from "@/components/dashboard/turnover-chart";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { AlertsWidget } from "@/components/dashboard/alerts-widget";
import { ActivityWidget } from "@/components/dashboard/activity-widget";
import { NewBookModal } from "@/components/dashboard/new-book-modal";

export default function DashboardPage() {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData>(initialZeroDashboardData);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  const loadData = async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      setErrorMessage(null);
      const result = await getDashboardData();
      setData(result);
      const now = new Date();
      setLastSyncTime(
        now.toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" })
      );
    } catch (err: any) {
      console.error("Dashboard məlumatları yüklənərkən xəta baş verdi:", err);
      setErrorMessage(err?.message || "Məlumatlar yüklənərkən xəta baş verdi.");
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);

    const handleUpdate = () => loadData(false);
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const handleAddNewBook = async (newBook: {
    title: string;
    author: string;
    category: string;
    copies: number;
  }) => {
    try {
      await createBook({
        title: newBook.title,
        author: newBook.author,
        category: newBook.category,
        language: "Azərbaycan",
        initialCopiesCount: newBook.copies,
        initialShelf: "Zal 1, Rəf A-1",
      });
      await loadData();
    } catch (err) {
      console.error("Kitab əlavə edilərkən xəta:", err);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • İdarəetmə Paneli
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
            Salam, {profile?.firstName || "Administrator"}
          </h1>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Kitabxana fondunun cari göstəriciləri, dövriyyə dinamikası və son əməliyyatlar
            {lastSyncTime ? ` • Son yenilənmə: ${lastSyncTime}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing || isLoading}
            title="Məlumatları yenilə"
            className="p-2.5 border border-[#E9E1F1] bg-[#FFFFFF] text-[#756B82] hover:text-[#24123F] hover:bg-[#F7F4FC] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#59358C]" : ""}`} />
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#59358C] hover:bg-[#38205C] active:bg-[#24123F] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Kitab Əlavə Et</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Key Statistics Ledger */}
      <section>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#E9E1F1] border border-[#E9E1F1]">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-[#FFFFFF] p-6 h-32 animate-pulse space-y-3">
                <div className="h-3 w-24 bg-[#F7F4FC]" />
                <div className="h-7 w-16 bg-[#E9E1F1]" />
              </div>
            ))}
          </div>
        ) : (
          <StatCards stats={data.stats} />
        )}
      </section>

      {/* Data Visualization */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TurnoverChart data={data.turnover} />
        </div>
        <div className="lg:col-span-1">
          <CategoryChart data={data.categories} />
        </div>
      </section>

      {/* Recent Activity & Urgent Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AlertsWidget alerts={data.overdueAlerts} />
        <ActivityWidget activities={data.recentActivities} />
      </section>

      <NewBookModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddNewBook}
      />
    </div>
  );
}
