import React from "react";
import { BookOpen } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description?: string;
  category?: string;
}

export function EmptyState({
  title,
  description = "Bu bölmədə hazırda göstəriləcək qeyd mövcud deyil.",
  category,
}: EmptyStateProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-[#E9E1F1]">
        <div>
          {category && (
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7651B5] mb-1 inline-block">
              {category}
            </span>
          )}
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
            {title}
          </h1>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-8 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
        <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-5">
          <BookOpen className="w-7 h-7" />
        </div>

        <h2 className="font-display text-xl font-bold text-[#21172D] mb-2">
          {title}
        </h2>

        <p className="text-sm text-[#756B82] max-w-md mx-auto leading-relaxed">
          {description}
        </p>

        <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-[#F7F4FC] border border-[#E9E1F1] text-[#59358C] text-xs font-semibold">
          <span>E-KİTABXANA</span>
        </div>
      </div>
    </div>
  );
}
