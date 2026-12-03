"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  Search,
  BookOpen,
  Clock,
  AlertTriangle,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  Loan,
  getLoans,
  returnBook,
} from "@/services/circulation-service";

export default function QaytarilmaPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterOverdueOnly, setFilterOverdueOnly] = useState(false);

  const [returningLoan, setReturningLoan] = useState<Loan | null>(null);
  const [returnCondition, setReturnCondition] = useState<"Əla" | "Yaxşı" | "Təmirə ehtiyac var" | "Yararsız">("Əla");
  const [returnNotes, setReturnNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchLoans = async () => {
    setIsLoading(true);
    try {
      const data = await getLoans();
      setLoans(data);
    } catch (err) {
      console.error("İstiqrazlar yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
    const handleUpdate = () => fetchLoans();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const activeLoans = useMemo(() => {
    return loans.filter((l) => l.status === "Aktiv" || l.status === "Gecikib");
  }, [loans]);

  const filteredLoans = useMemo(() => {
    return activeLoans.filter((l) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        l.inventoryNumber.toLowerCase().includes(q) ||
        l.readerTicket.toLowerCase().includes(q) ||
        l.readerName.toLowerCase().includes(q) ||
        l.bookTitle.toLowerCase().includes(q);

      const isOverdue = l.dueDate < today;
      const matchesOverdue = !filterOverdueOnly || isOverdue;

      return matchesSearch && matchesOverdue;
    });
  }, [activeLoans, searchQuery, filterOverdueOnly, today]);

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returningLoan) return;

    setIsSubmitting(true);
    try {
      await returnBook({
        loanId: returningLoan.id,
        conditionAtReturn: returnCondition,
        notes: returnNotes.trim(),
      });

      setSuccessMessage(
        `"${returningLoan.bookTitle}" (${returningLoan.inventoryNumber}) kitabı uğurla kitabxana fonduna qəbul edildi.`
      );
      setReturningLoan(null);
      setReturnNotes("");
      await fetchLoans();
    } catch (err) {
      console.error("Kitab qaytarılarkən xəta:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const overdueCount = activeLoans.filter((l) => l.dueDate < today).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Qəbul və Yoxlama
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Kitab Qaytarılması
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {activeLoans.length} aktiv istiqraz
            </span>
            {overdueCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {overdueCount} gecikmə
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Oxuculardan kitabların geri qəbul edilməsi və fiziki vəziyyətinin yoxlanılması
          </p>
        </div>

        <Link
          href="/verilme"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[#D8C9EF] hover:bg-[#F7F4FC] text-[#24123F] text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4 text-[#59358C]" />
          <span>Kitab Verilməsi Bölməsi</span>
        </Link>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Kitab fonda qaytarıldı!</p>
              <p className="text-xs text-emerald-800 mt-0.5">{successMessage}</p>
            </div>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-700 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Overdue Filter */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Sürətli axtarış: İnventar № (məs: INV-1001) və ya Oxucu adı..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] font-mono"
            />
          </div>

          <div className="sm:col-span-4 flex items-center sm:justify-end">
            <label className="flex items-center gap-2 cursor-pointer select-none px-3 py-2.5 bg-[#F7F4FC] border border-[#E9E1F1] hover:bg-[#D8C9EF]/30 transition-colors w-full sm:w-auto">
              <input
                type="checkbox"
                checked={filterOverdueOnly}
                onChange={(e) => setFilterOverdueOnly(e.target.checked)}
                className="w-4 h-4 accent-rose-600"
              />
              <span className="text-xs font-semibold text-[#21172D]">
                Yalnız gecikdirilmiş kitablar ({overdueCount})
              </span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Qaytarılması gözlənilən: <strong className="text-[#21172D]">{filteredLoans.length}</strong> / {activeLoans.length} nüsxə
          </span>
          {(searchQuery || filterOverdueOnly) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setFilterOverdueOnly(false);
              }}
              className="text-[#59358C] hover:underline font-semibold"
            >
              Axtarışı sıfırla
            </button>
          )}
        </div>
      </div>

      {/* Table or Empty State */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Aktiv istiqrazlar yüklənir...
        </div>
      ) : activeLoans.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Hazırda oxucularda heç bir aktiv kitab yoxdur
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Bütün nüsxələr vaxtında kitabxana fonduna təhvil verilib və ya hazırda yeni istiqraz əməliyyatı qeydə alınmayıb.
          </p>
          <Link
            href="/verilme"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>Kitab verilməsi bölməsinə keç</span>
          </Link>
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <Search className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarışa uyğun aktiv istiqraz tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Daxil edilmiş inventar nömrəsini və ya oxucu adını yenidən yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setFilterOverdueOnly(false);
            }}
            className="px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C]"
          >
            Axtarışı təmizlə
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F4FC] border-b border-[#E9E1F1] text-[10px] font-bold text-[#756B82] uppercase tracking-wider">
                  <th className="py-3.5 px-4">İnventar №</th>
                  <th className="py-3.5 px-4">Kitabın Adı</th>
                  <th className="py-3.5 px-4">Oxucu</th>
                  <th className="py-3.5 px-4">Verilmə Tarixi</th>
                  <th className="py-3.5 px-4">Son Qaytarılma Tarixi</th>
                  <th className="py-3.5 px-4 text-center">Gecikmə Statusu</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {filteredLoans.map((loan) => {
                  const isOverdue = loan.dueDate < today;
                  const dueTime = new Date(loan.dueDate).getTime();
                  const nowTime = new Date(today).getTime();
                  const diffDays = Math.max(1, Math.round((nowTime - dueTime) / (1000 * 60 * 60 * 24)));

                  return (
                    <tr key={loan.id} className="hover:bg-[#F7F4FC]/60 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-[#24123F] bg-[#F7F4FC] px-2.5 py-1 border border-[#D8C9EF] text-xs">
                          {loan.inventoryNumber}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="max-w-xs">
                          <span className="font-bold text-[#21172D] block truncate">
                            {loan.bookTitle}
                          </span>
                          <span className="text-[11px] text-[#756B82] block truncate">
                            {loan.bookAuthor}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#21172D]">{loan.readerName}</div>
                        <div className="text-[11px] text-[#59358C] font-medium truncate max-w-[240px]">
                          {loan.readerTypeSnapshot ||
                            (loan.readerCategory === "Müəllim" || (loan as any).readerRole === "teacher"
                              ? `Müəllim${loan.position ? ` • ${loan.position}` : ""}`
                              : `Tələbə${loan.specialty ? ` • ${loan.specialty}` : ""}${loan.courseYear ? ` (${loan.courseYear})` : ""}`)}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-[#756B82] font-mono text-[11px]">
                        {loan.issueDate}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px]">
                        <span className={isOverdue ? "text-rose-700 font-bold" : "text-[#21172D]"}>
                          {loan.dueDate}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <AlertTriangle className="w-3 h-3" />
                            {diffDays} gün gecikir
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Clock className="w-3 h-3" />
                            Vaxtındadır
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setReturningLoan(loan);
                            setReturnCondition("Əla");
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors"
                        >
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          <span>Fonda Qaytar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returningLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#24123F]/75 backdrop-blur-xs transition-opacity"
            onClick={() => setReturningLoan(null)}
          />

          <div className="relative w-full max-w-md bg-[#FFFFFF] border border-[#E9E1F1] shadow-2xl z-10 animate-soft-scale overflow-hidden">
            <div className="px-6 py-4 bg-[#24123F] text-[#FFFFFF] flex items-center justify-between border-b border-[#38205C]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-[#59358C] flex items-center justify-center">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#FFFFFF]">Kitabın Qəbulu</h3>
                  <p className="text-xs text-[#D8C9EF] font-mono">{returningLoan.inventoryNumber}</p>
                </div>
              </div>
              <button onClick={() => setReturningLoan(null)} className="p-1 text-[#D8C9EF] hover:text-[#FFFFFF]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-[#F7F4FC] border border-[#E9E1F1] space-y-1">
                <span className="text-[#756B82] block font-medium text-[11px]">Qaytarılan Nəşr:</span>
                <span className="font-bold text-[#21172D] block truncate text-xs">{returningLoan.bookTitle}</span>
                <span className="text-[#756B82] block text-[11px]">Oxucu: {returningLoan.readerName}</span>
              </div>

              <div>
                <label className="block font-bold text-[#21172D] mb-1.5">
                  Fiziki Vəziyyəti Təsdiqləyin:
                </label>
                <select
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value as any)}
                  className="w-full px-3 py-2.5 text-xs bg-[#F7F4FC] border border-[#E9E1F1] focus:outline-none focus:border-[#7651B5] font-semibold text-[#21172D]"
                >
                  <option value="Əla">Əla (Zədəsiz)</option>
                  <option value="Yaxşı">Yaxşı (Təbii köhnəlmə)</option>
                  <option value="Təmirə ehtiyac var">Təmirə ehtiyac var (Cırılıb/Ləkələnib)</option>
                  <option value="Yararsız">Yararsız (Fonddan silinməli)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#21172D] mb-1">
                  Qeyd (İstəyə görə):
                </label>
                <input
                  type="text"
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Məs: Cildi bərpa olunmalıdır..."
                  className="w-full px-3 py-2.5 text-xs bg-[#F7F4FC] border border-[#E9E1F1] focus:outline-none focus:border-[#7651B5]"
                />
              </div>

              <div className="pt-3 border-t border-[#E9E1F1] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReturningLoan(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-[#756B82] hover:text-[#21172D]"
                >
                  İmtina
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? "İcra olunur..." : "Fonda Qaytar"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
