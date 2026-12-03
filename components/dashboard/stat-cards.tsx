"use client";

import React from "react";
import {
  BookOpen,
  Layers,
  CheckCircle2,
  ArrowUpRight,
  AlertTriangle,
  Users,
} from "lucide-react";
import { DashboardStats } from "@/services/dashboard-service";

interface StatCardsProps {
  stats: DashboardStats;
}

export function StatCards({ stats }: StatCardsProps) {
  const cards = [
    {
      title: "Ümumi kitab fondu",
      subtitle: "Unikal adlar",
      value: stats.totalTitles,
      icon: BookOpen,
      accentBar: "bg-[#24123F]",
      iconClass: "text-[#24123F] bg-[#F7F4FC] border-[#D8C9EF]",
      badge: stats.totalTitles === 0 ? "Bazada qeyd yoxdur" : `${stats.totalTitles} adda kitab`,
      badgeClass: "bg-[#F7F4FC] text-[#59358C] border border-[#E9E1F1]",
    },
    {
      title: "Fiziki nüsxələr",
      subtitle: "Bütün inventar",
      value: stats.totalCopies,
      icon: Layers,
      accentBar: "bg-[#59358C]",
      iconClass: "text-[#59358C] bg-[#F7F4FC] border-[#D8C9EF]",
      badge: stats.totalCopies === 0 ? "0 inventar" : `${stats.totalCopies} fiziki nüsxə`,
      badgeClass: "bg-[#F7F4FC] text-[#21172D] border border-[#E9E1F1]",
    },
    {
      title: "Mövcud nüsxələr",
      subtitle: "Rəfdə / Təhvilə hazır",
      value: stats.availableCopies,
      icon: CheckCircle2,
      accentBar: "bg-emerald-600",
      iconClass: "text-emerald-700 bg-emerald-50 border-emerald-200",
      badge: stats.availableCopies === 0 ? "Mövcud nüsxə yoxdur" : "Təhvilə hazır",
      badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    {
      title: "Verilmiş nüsxələr",
      subtitle: "Oxucularda aktiv",
      value: stats.borrowedCopies,
      icon: ArrowUpRight,
      accentBar: "bg-[#7651B5]",
      iconClass: "text-[#7651B5] bg-[#F7F4FC] border-[#D8C9EF]",
      badge: stats.borrowedCopies === 0 ? "Aktiv istiqraz yoxdur" : "Dövriyyədə",
      badgeClass: "bg-[#F7F4FC] text-[#7651B5] border border-[#D8C9EF]",
    },
    {
      title: "Gecikdirilmiş nüsxələr",
      subtitle: "Müddəti ötən kitablar",
      value: stats.overdueCopies,
      icon: AlertTriangle,
      accentBar: stats.overdueCopies > 0 ? "bg-rose-600" : "bg-[#A88BD7]",
      iconClass:
        stats.overdueCopies > 0
          ? "text-rose-700 bg-rose-50 border-rose-200"
          : "text-[#756B82] bg-[#F7F4FC] border-[#E9E1F1]",
      badge: stats.overdueCopies > 0 ? "Təcili tədbir tələb olunur" : "Gecikmə yoxdur",
      badgeClass:
        stats.overdueCopies > 0
          ? "bg-rose-50 text-rose-700 border border-rose-200"
          : "bg-[#F7F4FC] text-[#756B82] border border-[#E9E1F1]",
    },
    {
      title: "Qeydiyyatlı oxucular",
      subtitle: "Tələbə və müəllimlər",
      value: stats.totalReaders,
      icon: Users,
      accentBar: "bg-[#38205C]",
      iconClass: "text-[#38205C] bg-[#F7F4FC] border-[#D8C9EF]",
      badge: stats.totalReaders === 0 ? "0 qeydiyyat" : `${stats.totalReaders} üzv`,
      badgeClass: "bg-[#F7F4FC] text-[#38205C] border border-[#E9E1F1]",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#E9E1F1] border border-[#E9E1F1]">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="relative bg-[#FFFFFF] p-5 sm:p-6 hover:bg-[#F7F4FC]/40 transition-colors flex flex-col justify-between group"
          >
            <div className={`absolute top-0 left-0 right-0 h-0.5 ${card.accentBar}`} />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#756B82]">
                  {card.subtitle}
                </p>
                <h3 className="text-sm font-bold text-[#21172D] mt-0.5">
                  {card.title}
                </h3>
              </div>
              <div
                className={`w-9 h-9 border flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${card.iconClass}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="pt-3 flex items-baseline justify-between gap-2 border-t border-[#E9E1F1]">
              <span className="font-display text-3xl font-bold text-[#21172D] tracking-tight">
                {card.value.toLocaleString("az-AZ")}
              </span>
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 ${card.badgeClass}`}>
                {card.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
