"use client";

import React from "react";
import { AlertCircle, Clock, CheckCircle2, User, BookOpen } from "lucide-react";
import { OverdueAlert } from "@/services/dashboard-service";

interface AlertsWidgetProps {
  alerts: OverdueAlert[];
}

export function AlertsWidget({ alerts }: AlertsWidgetProps) {
  const hasAlerts = alerts && alerts.length > 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E9E1F1]">
        <div>
          <h2 className="font-display text-base font-bold text-[#21172D] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#7651B5]" />
            Yaxınlaşan və Gecikən Qaytarmalar
          </h2>
          <p className="text-xs text-[#756B82] mt-0.5">
            Müddəti bitmiş və ya təhvil vaxtı çatan kitab istiqrazları
          </p>
        </div>
        {hasAlerts && (
          <span className="px-2.5 py-0.5 text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            {alerts.length} bildiriş
          </span>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-center min-h-[220px]">
        {!hasAlerts ? (
          <div className="text-center py-8 px-4 flex flex-col items-center justify-center bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
            <div className="w-11 h-11 bg-[#FFFFFF] border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-[#21172D] mb-1">
              Gecikən və ya riskli qaytarma yoxdur
            </h4>
            <p className="text-xs text-[#756B82] max-w-sm leading-relaxed">
              Bütün verilmiş kitablar vaxtında qaytarılıb və ya hazırda müddəti ötən aktiv istiqraz qeydə alınmayıb.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E1F1] text-[10px] font-bold text-[#756B82] uppercase tracking-wider">
                  <th className="pb-2.5">Oxucu</th>
                  <th className="pb-2.5">Kitab</th>
                  <th className="pb-2.5">Son Tarix</th>
                  <th className="pb-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1] text-xs text-[#21172D]">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-[#F7F4FC]/70 transition-colors">
                    <td className="py-3 pr-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-[#F7F4FC] border border-[#E9E1F1] flex items-center justify-center text-[#59358C] flex-shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="font-semibold text-[#21172D]">{alert.readerName}</div>
                          <div className="text-[10px] text-[#756B82] font-mono">{alert.readerCard}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-1.5 font-medium text-[#21172D] truncate max-w-[180px]">
                        <BookOpen className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                        <span className="truncate">{alert.bookTitle}</span>
                      </div>
                    </td>
                    <td className="py-3 px-2 font-mono text-[#756B82]">
                      {alert.dueDate}
                    </td>
                    <td className="py-3 pl-2 text-right">
                      {alert.status === "gecikib" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertCircle className="w-3 h-3" />
                          {alert.daysOverdue} gün gecikir
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          Yaxınlaşır
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
