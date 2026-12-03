"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { BarChart3, Info } from "lucide-react";
import { TurnoverDataPoint } from "@/services/dashboard-service";

interface TurnoverChartProps {
  data: TurnoverDataPoint[];
}

export function TurnoverChart({ data }: TurnoverChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const hasData = data && data.length > 0 && data.some((d) => d.borrowed > 0 || d.returned > 0);

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6 pb-3 border-b border-[#E9E1F1]">
        <div>
          <h2 className="font-display text-base font-bold text-[#21172D]">
            Kitab Dövriyyəsi Dinamikası
          </h2>
          <p className="text-xs text-[#756B82] mt-0.5">
            Aylıq kitab verilməsi və qaytarılması göstəriciləri
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#21172D] font-medium">
            <span className="w-2.5 h-2.5 bg-[#59358C]" />
            Verilən
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#21172D] font-medium">
            <span className="w-2.5 h-2.5 bg-[#A88BD7]" />
            Qaytarılan
          </span>
        </div>
      </div>

      <div className="h-64 sm:h-72 w-full flex items-center justify-center">
        {!isMounted ? (
          <div className="text-xs text-[#756B82]">Yüklənir...</div>
        ) : !hasData ? (
          <div className="text-center p-6 flex flex-col items-center justify-center h-full w-full bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
            <div className="w-11 h-11 bg-[#FFFFFF] border border-[#E9E1F1] flex items-center justify-center text-[#7651B5] mb-3">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-[#21172D] mb-1">
              Hələlik dövriyyə statistikası formalaşmayıb
            </h4>
            <p className="text-xs text-[#756B82] max-w-sm leading-relaxed">
              Kitab verilməsi və ya qaytarılması əməliyyatları icra edildikcə aylıq dinamika burada əks olunacaq.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E9E1F1] text-[#59358C] text-[11px] font-semibold">
              <Info className="w-3 h-3" />
              0 dövriyyə qeydi
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9E1F1" />
              <XAxis
                dataKey="period"
                stroke="#756B82"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#756B82"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#24123F",
                  borderColor: "#38205C",
                  borderRadius: "2px",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
                itemStyle={{ color: "#FFFFFF", padding: "2px 0" }}
                labelStyle={{ fontWeight: "bold", color: "#D8C9EF", marginBottom: "4px" }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="square" />
              <Bar
                name="Verilən kitablar"
                dataKey="borrowed"
                fill="#59358C"
                radius={[2, 2, 0, 0]}
              />
              <Bar
                name="Qaytarılan kitablar"
                dataKey="returned"
                fill="#A88BD7"
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
