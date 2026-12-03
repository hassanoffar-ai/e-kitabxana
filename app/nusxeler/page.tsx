"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Layers,
  Search,
  MapPin,
  Edit,
  Trash2,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import {
  BookCopy,
  getCopies,
  deleteCopy,
} from "@/services/books-service";
import { EditCopyModal } from "@/components/copies/edit-copy-modal";

export default function NusxelerPage() {
  const [copies, setCopies] = useState<BookCopy[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchInv, setSearchInv] = useState("");
  const [filterShelf, setFilterShelf] = useState("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCondition, setFilterCondition] = useState<string>("all");

  const [editingCopy, setEditingCopy] = useState<BookCopy | null>(null);

  const fetchCopies = async () => {
    setIsLoading(true);
    try {
      const data = await getCopies();
      setCopies(data);
    } catch (err) {
      console.error("Nüsxələr yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCopies();
    const handleUpdate = () => fetchCopies();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const shelfLocationsList = useMemo(() => {
    const set = new Set<string>();
    copies.forEach((c) => {
      if (c.shelfLocation) set.add(c.shelfLocation);
    });
    return Array.from(set);
  }, [copies]);

  const filteredCopies = useMemo(() => {
    return copies.filter((copy) => {
      const q = searchInv.toLowerCase().trim();
      const matchesSearch =
        !q ||
        copy.inventoryNumber.toLowerCase().includes(q) ||
        copy.bookTitle.toLowerCase().includes(q) ||
        copy.bookAuthor.toLowerCase().includes(q);

      const matchesShelf = filterShelf === "all" || copy.shelfLocation === filterShelf;
      const matchesStatus = filterStatus === "all" || copy.status === filterStatus;
      const matchesCondition = filterCondition === "all" || copy.condition === filterCondition;

      return matchesSearch && matchesShelf && matchesStatus && matchesCondition;
    });
  }, [copies, searchInv, filterShelf, filterStatus, filterCondition]);

  const handleDeleteCopy = async (copy: BookCopy) => {
    if (confirm(`"${copy.inventoryNumber}" nömrəli fiziki nüsxəni bazadan silmək istədiyinizdən əminsiniz?`)) {
      await deleteCopy(copy.id);
      fetchCopies();
    }
  };

  const availableCount = copies.filter((c) => c.status === "Fondda").length;
  const borrowedCount = copies.filter((c) => c.status === "Oxucuda").length;
  const repairCount = copies.filter((c) => c.condition === "Təmirə ehtiyac var" || c.condition === "Yararsız").length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • İnventar Uçotu
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Fiziki Nüsxələr
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {copies.length} nüsxə
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Unikal inventar nömrələri, fiziki vəziyyət və rəf ünvanlarının idarə olunması
          </p>
        </div>

        <Link
          href="/kitablar"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[#D8C9EF] hover:bg-[#F7F4FC] text-[#24123F] text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4 text-[#59358C]" />
          <span>Kitab Fonduna Keç</span>
        </Link>
      </div>

      {/* KPI Ledger Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E9E1F1] border border-[#E9E1F1]">
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-[#756B82] block uppercase tracking-wider">Cəmi Nüsxə</span>
          <span className="font-display text-2xl font-bold text-[#21172D] mt-1 block">{copies.length}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-emerald-700 block uppercase tracking-wider">Rəfdə / Hazır</span>
          <span className="font-display text-2xl font-bold text-emerald-700 mt-1 block">{availableCount}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-[#59358C] block uppercase tracking-wider">Oxucuda</span>
          <span className="font-display text-2xl font-bold text-[#59358C] mt-1 block">{borrowedCount}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-amber-700 block uppercase tracking-wider">Təmir / Yararsız</span>
          <span className="font-display text-2xl font-bold text-amber-700 mt-1 block">{repairCount}</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4 relative">
            <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInv}
              onChange={(e) => setSearchInv(e.target.value)}
              placeholder="İnventar № və ya Kitab adı..."
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] font-mono"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={filterShelf}
              onChange={(e) => setFilterShelf(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Rəf Yerləri</option>
              {shelfLocationsList.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={filterCondition}
              onChange={(e) => setFilterCondition(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Fiziki Vəziyyətlər</option>
              <option value="Əla">Əla vəziyyətdə</option>
              <option value="Yaxşı">Yaxşı vəziyyətdə</option>
              <option value="Təmirə ehtiyac var">Təmirə ehtiyac var</option>
              <option value="Yararsız">Yararsız</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Statuslar</option>
              <option value="Fondda">Fondda (Rəfdə)</option>
              <option value="Oxucuda">Oxucuda</option>
              <option value="Silinib">Silinib</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Göstərilən nüsxə sayı: <strong className="text-[#21172D]">{filteredCopies.length}</strong> / {copies.length}
          </span>
          {(searchInv || filterShelf !== "all" || filterStatus !== "all" || filterCondition !== "all") && (
            <button
              onClick={() => {
                setSearchInv("");
                setFilterShelf("all");
                setFilterStatus("all");
                setFilterCondition("all");
              }}
              className="text-[#59358C] hover:underline font-semibold"
            >
              Filtrləri sıfırla
            </button>
          )}
        </div>
      </div>

      {/* Table or Empty State */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Fiziki nüsxələr yüklənir...
        </div>
      ) : copies.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <Layers className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Bazada heç bir fiziki nüsxə qeydiyyatı yoxdur
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Kitab fonduna yeni nəşr əlavə edərkən nüsxə sayını qeyd etdikdə, sistem avtomatik olaraq unikal inventar nömrələri formalaşdıracaq.
          </p>
          <Link
            href="/kitablar"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>Kitab fonduna daxil ol və əlavə et</span>
          </Link>
        </div>
      ) : filteredCopies.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <Search className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarışa uyğun fiziki nüsxə tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            İnventar nömrəsini və ya tətbiq olunmuş rəf/status filtrlərini yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchInv("");
              setFilterShelf("all");
              setFilterStatus("all");
              setFilterCondition("all");
            }}
            className="px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C]"
          >
            Filtrləri təmizlə
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F4FC] border-b border-[#E9E1F1] text-[10px] font-bold text-[#756B82] uppercase tracking-wider">
                  <th className="py-3.5 px-4">İnventar №</th>
                  <th className="py-3.5 px-4">Aid Olduğu Kitab</th>
                  <th className="py-3.5 px-4">Rəf Ünvanı</th>
                  <th className="py-3.5 px-4">Fiziki Vəziyyəti</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {filteredCopies.map((copy) => (
                  <tr key={copy.id} className="hover:bg-[#F7F4FC]/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-[#24123F] bg-[#F7F4FC] px-2.5 py-1 border border-[#D8C9EF] text-xs">
                        {copy.inventoryNumber}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="max-w-xs">
                        <span className="font-bold text-[#21172D] block truncate">
                          {copy.bookTitle}
                        </span>
                        <span className="text-[11px] text-[#756B82] block">
                          {copy.bookAuthor}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-[#21172D] font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                        <span>{copy.shelfLocation}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold ${
                          copy.condition === "Əla"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : copy.condition === "Yaxşı"
                            ? "bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]"
                            : copy.condition === "Təmirə ehtiyac var"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {copy.condition === "Təmirə ehtiyac var" && (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {copy.condition}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold ${
                          copy.status === "Fondda"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : copy.status === "Oxucuda"
                            ? "bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {copy.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setEditingCopy(copy)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[#24123F] hover:bg-[#F7F4FC] border border-[#E9E1F1] font-semibold text-[11px]"
                        >
                          <Edit className="w-3.5 h-3.5 text-[#59358C]" />
                          <span>Redaktə et</span>
                        </button>
                        <button
                          onClick={() => handleDeleteCopy(copy)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-rose-700 hover:bg-rose-50 border border-[#E9E1F1] font-semibold text-[11px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Sil</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EditCopyModal
        isOpen={Boolean(editingCopy)}
        copy={editingCopy}
        onClose={() => setEditingCopy(null)}
        onSuccess={fetchCopies}
      />
    </div>
  );
}
