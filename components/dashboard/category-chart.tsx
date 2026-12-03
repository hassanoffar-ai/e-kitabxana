"use client";

import React, { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { PieChart as PieChartIcon, Info } from "lucide-react";
import { CategoryDistribution } from "@/services/dashboard-service";

interface CategoryChartProps {
  data: CategoryDistribution[];
}

const VIOLET_SERIES = [
  "#24123F",
  "#59358C",
  "#7651B5",
  "#A88BD7",
  "#D8C9EF",
  "#38205C",
];

export function CategoryChart({ data }: CategoryChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const hasData = data && data.length > 0 && data.some((item) => item.count > 0);

  return (
    <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="mb-6 pb-3 border-b border-[#E9E1F1]">
        <h2 className="font-display text-base font-bold text-[#21172D]">
          Fondun Sahələr Üzrə Bölgüsü
        </h2>
        <p className="text-xs text-[#756B82] mt-0.5">
          Kitabların ixtisas və kateqoriyalara görə proporsiyası
        </p>
      </div>

      <div className="h-64 sm:h-72 w-full flex items-center justify-center">
        {!isMounted ? (
          <div className="text-xs text-[#756B82]">Yüklənir...</div>
        ) : !hasData ? (
          <div className="text-center p-6 flex flex-col items-center justify-center h-full w-full bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
            <div className="w-11 h-11 bg-[#FFFFFF] border border-[#E9E1F1] flex items-center justify-center text-[#7651B5] mb-3">
              <PieChartIcon className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-[#21172D] mb-1">
              Sahə bölgüsü hələ formalaşmayıb
            </h4>
            <p className="text-xs text-[#756B82] max-w-sm leading-relaxed">
              Sistemə kitab nüsxələri daxil edildikcə kateqoriyalar üzrə paylanma burada göstəriləcək.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E9E1F1] text-[#59358C] text-[11px] font-semibold">
              <Info className="w-3 h-3" />
              Kateqoriya qeydiyyatı gözlənilir
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={84}
                paddingAngle={3}
                dataKey="count"
                nameKey="name"
              >
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={VIOLET_SERIES[index % VIOLET_SERIES.length]}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any, name: any) => [
                  `${value ?? 0} nüsxə`,
                  String(name),
                ]}
                contentStyle={{
                  backgroundColor: "#24123F",
                  borderColor: "#38205C",
                  borderRadius: "2px",
                  color: "#FFFFFF",
                  fontSize: "12px",
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconType="square"
                wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
