"use client";

import React from "react";
import { History, ArrowUpRight, ArrowDownLeft, BookOpen, Clock } from "lucide-react";
import { RecentActivity } from "@/services/dashboard-service";

interface ActivityWidgetProps {
  activities: RecentActivity[];
}

export function ActivityWidget({ activities }: ActivityWidgetProps) {
  const hasActivities = activities && activities.length > 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E9E1F1]">
        <div>
          <h2 className="font-display text-base font-bold text-[#21172D] flex items-center gap-2">
            <History className="w-4 h-4 text-[#59358C]" />
            Son Əməliyyatlar
          </h2>
          <p className="text-xs text-[#756B82] mt-0.5">
            Kitabxana fondunun son hərəkət jurnalı
          </p>
        </div>
        {hasActivities && (
          <span className="text-xs text-[#756B82] font-semibold">
            Son {activities.length} qeyd
          </span>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-center min-h-[220px]">
        {!hasActivities ? (
          <div className="text-center py-8 px-4 flex flex-col items-center justify-center bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
            <div className="w-11 h-11 bg-[#FFFFFF] border border-[#E9E1F1] flex items-center justify-center text-[#7651B5] mb-3">
              <History className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-[#21172D] mb-1">
              Hələlik heç bir əməliyyat qeydə alınmayıb
            </h4>
            <p className="text-xs text-[#756B82] max-w-sm leading-relaxed">
              Oxuculara kitab verildikdə və ya geri qaytarıldıqda bütün əməliyyat tarixçəsi burada görünəcək.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E9E1F1]">
            {activities.map((act) => {
              const isBorrow = act.action === "verilme";
              return (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-[#F7F4FC]/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 flex items-center justify-center flex-shrink-0 border ${
                        isBorrow
                          ? "bg-[#F7F4FC] text-[#59358C] border-[#D8C9EF]"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {isBorrow ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownLeft className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#21172D] truncate">
                        <span>{act.readerName}</span>
                        <span className="text-[#756B82] font-normal ml-1">
                          {isBorrow ? "kitabı götürdü" : "kitabı qaytardı"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#756B82] truncate mt-0.5">
                        <BookOpen className="w-3 h-3 text-[#7651B5] flex-shrink-0" />
                        <span className="truncate">{act.bookTitle}</span>
                        <span>•</span>
                        <span className="font-mono text-[10px]">
                          {act.inventoryNumber}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-[#756B82] font-mono flex-shrink-0">
                    <Clock className="w-3 h-3 text-[#A88BD7]" />
                    <span>{act.timestamp}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
