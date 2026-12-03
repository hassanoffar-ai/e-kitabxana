"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Layers,
  Clock,
  ShieldCheck,
  RefreshCw,
  X,
} from "lucide-react";
import {
  BookCopy,
  getCopies,
  verifyAuditCopy,
  getInventoryHistory,
  InventoryAuditItem,
  CopyCondition,
  CopyStatus,
} from "@/services/books-service";

export default function InventarPage() {
  const [copies, setCopies] = useState<BookCopy[]>([]);
  const [auditHistory, setAuditHistory] = useState<InventoryAuditItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [scanInput, setScanInput] = useState("");
  const [activeScannedCopy, setActiveScannedCopy] = useState<BookCopy | null>(null);
  const [scanFeedback, setScanFeedback] = useState<{ type: "success" | "warning" | "error"; text: string } | null>(null);

  const [newShelfLocation, setNewShelfLocation] = useState("");
  const [newCondition, setNewCondition] = useState<CopyCondition>("Əla");
  const [isChangingShelf, setIsChangingShelf] = useState(false);
  const [isChangingCondition, setIsChangingCondition] = useState(false);

  const [selectedShelf, setSelectedShelf] = useState<string>("all");
  const [auditFilter, setAuditFilter] = useState<"all" | "verified" | "pending">("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const fetchCopies = async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const [data, hist] = await Promise.all([
        getCopies(),
        getInventoryHistory(20).catch(() => []),
      ]);
      setCopies(data);
      setAuditHistory(hist);
    } catch (err) {
      console.error("Nüsxələr yüklənərkən xəta:", err);
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCopies(false);
    const handleUpdate = () => fetchCopies(false);
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const shelfList = useMemo(() => {
    const set = new Set<string>();
    copies.forEach((c) => {
      if (c.shelfLocation) set.add(c.shelfLocation);
    });
    return Array.from(set);
  }, [copies]);

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = scanInput.trim().toUpperCase();
    if (!query) return;

    const found = copies.find(
      (c) => c.inventoryNumber.toUpperCase() === query || c.inventoryNumber.toUpperCase().includes(query)
    );

    if (found) {
      setActiveScannedCopy(found);
      setNewShelfLocation(found.shelfLocation);
      setNewCondition(found.condition);
      setIsChangingShelf(false);
      setIsChangingCondition(false);
      setScanFeedback({
        type: "success",
        text: `Nüsxə tapıldı: ${found.inventoryNumber} - "${found.bookTitle}"`,
      });
    } else {
      setActiveScannedCopy(null);
      setScanFeedback({
        type: "error",
        text: `"${query}" nömrəli nüsxə bazada tapılmadı! Zəhmət olmasa nömrəni dəqiqləşdirin.`,
      });
    }
  };

  const handleVerifyInPlace = async (copy: BookCopy) => {
    try {
      const updated = await verifyAuditCopy(copy.id, {
        condition: copy.condition,
        shelfLocation: copy.shelfLocation,
        status: "Fondda",
      });
      setActiveScannedCopy(updated);
      setScanFeedback({
        type: "success",
        text: `"${copy.inventoryNumber}" nüsxəsi təsdiqləndi: Yoxlanılıb və rəfdədir.`,
      });
      setScanInput("");
      inputRef.current?.focus();
      await fetchCopies();
    } catch (err) {
      console.error("Audit təsdiqlənərkən xəta:", err);
    }
  };

  const handleSaveShelf = async (copy: BookCopy) => {
    if (!newShelfLocation.trim()) return;
    try {
      const updated = await verifyAuditCopy(copy.id, {
        shelfLocation: newShelfLocation.trim(),
        condition: copy.condition,
        status: copy.status === "İtmiş" ? "Fondda" : copy.status,
      });
      setActiveScannedCopy(updated);
      setIsChangingShelf(false);
      setScanFeedback({
        type: "success",
        text: `Rəf yeri dəyişdirildi: ${updated.shelfLocation}`,
      });
      await fetchCopies();
    } catch (err) {
      console.error("Rəf yeri yenilənərkən xəta:", err);
    }
  };

  const handleSaveCondition = async (copy: BookCopy, statusOverride?: CopyStatus) => {
    try {
      const updated = await verifyAuditCopy(copy.id, {
        condition: newCondition,
        status: statusOverride || copy.status,
      });
      setActiveScannedCopy(updated);
      setIsChangingCondition(false);
      setScanFeedback({
        type: "warning",
        text:
          statusOverride === "İtmiş"
            ? `Nüsxə itmiş elan edildi və fond uçotundan çıxarıldı.`
            : `Fiziki vəziyyəti yeniləndi: ${newCondition}`,
      });
      await fetchCopies();
    } catch (err) {
      console.error("Vəziyyət yenilənərkən xəta:", err);
    }
  };

  const filteredAuditCopies = useMemo(() => {
    return copies.filter((c) => {
      const matchesShelf = selectedShelf === "all" || c.shelfLocation === selectedShelf;
      const isVerified = c.auditStatus === "Yoxlanılıb";
      const matchesAudit =
        auditFilter === "all" ||
        (auditFilter === "verified" && isVerified) ||
        (auditFilter === "pending" && !isVerified);
      return matchesShelf && matchesAudit;
    });
  }, [copies, selectedShelf, auditFilter]);

  const totalCopiesCount = copies.length;
  const verifiedCount = copies.filter((c) => c.auditStatus === "Yoxlanılıb").length;
  const pendingCount = totalCopiesCount - verifiedCount;
  const repairOrLostCount = copies.filter(
    (c) => c.condition === "Təmirə ehtiyac var" || c.condition === "Yararsız" || c.status === "İtmiş"
  ).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Dövri Audit
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
            İnventarlaşdırma və Rəf Yoxlanışı
          </h1>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Fiziki nüsxələrin rəflər üzrə faktiki mövcudluğunun və vəziyyətinin təsdiqi
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchCopies(true)}
          disabled={isRefreshing || isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFFFFF] border border-[#D8C9EF] text-[#24123F] hover:bg-[#F7F4FC] text-xs font-bold transition-colors self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#59358C] ${isRefreshing ? "animate-spin" : ""}`} />
          <span>Məlumatları Yenilə</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E9E1F1] border border-[#E9E1F1]">
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-[#756B82] block uppercase tracking-wider">Cəmi Nüsxə</span>
          <span className="font-display text-2xl font-bold text-[#21172D] mt-1 block">{totalCopiesCount}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-emerald-700 block uppercase tracking-wider">Yoxlanılıb</span>
          <span className="font-display text-2xl font-bold text-emerald-700 mt-1 block">{verifiedCount}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-amber-700 block uppercase tracking-wider">Yoxlama Gözləyir</span>
          <span className="font-display text-2xl font-bold text-amber-700 mt-1 block">{pendingCount}</span>
        </div>
        <div className="p-4 bg-[#FFFFFF]">
          <span className="text-[10px] font-bold text-rose-700 block uppercase tracking-wider">Təmir / İtmiş</span>
          <span className="font-display text-2xl font-bold text-rose-700 mt-1 block">{repairOrLostCount}</span>
        </div>
      </div>

      {/* Rapid Scan Panel */}
      <div className="bg-[#24123F] text-[#FFFFFF] p-6 sm:p-8 border border-[#38205C] space-y-5">
        <div className="max-w-xl space-y-2">
          <span className="text-[10px] uppercase font-bold tracking-[0.14em] text-[#D8C9EF] bg-[#38205C] px-2.5 py-0.5 border border-[#59358C] inline-block">
            Klaviaturadan Sürətli Yoxlama
          </span>
          <h2 className="font-display text-xl font-bold text-[#FFFFFF]">
            İnventar Nömrəsi ilə Anlıq Yoxlama
          </h2>
          <p className="text-xs text-[#D8C9EF]/85 leading-relaxed">
            Nüsxənin üzərindəki inventar nömrəsini daxil edib <b>Enter</b> düyməsini basın.
          </p>
        </div>

        <form onSubmit={handleScanSubmit} className="max-w-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="İnventar № daxil edin (Məs: INV-1001)..."
              className="w-full pl-4 pr-10 py-3.5 text-sm bg-[#FFFFFF] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:ring-2 focus:ring-[#A88BD7] font-mono font-bold"
            />
            {scanInput && (
              <button
                type="button"
                onClick={() => setScanInput("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#756B82] hover:text-[#24123F]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="px-6 py-3.5 bg-[#7651B5] hover:bg-[#59358C] text-[#FFFFFF] font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 flex-shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Axtar / Yoxla</span>
          </button>
        </form>

        {scanFeedback && (
          <div
            className={`p-3.5 text-xs sm:text-sm flex items-center justify-between gap-3 ${
              scanFeedback.type === "success"
                ? "bg-emerald-950/60 border border-emerald-400/50 text-emerald-200"
                : scanFeedback.type === "warning"
                ? "bg-amber-950/60 border border-amber-400/50 text-amber-200"
                : "bg-rose-950/60 border border-rose-400/50 text-rose-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {scanFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{scanFeedback.text}</span>
            </div>
            <button onClick={() => setScanFeedback(null)} className="p-1 opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeScannedCopy && (
          <div className="bg-[#38205C] border border-[#59358C] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#59358C]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#7651B5] text-[#FFFFFF] font-mono font-bold flex items-center justify-center text-xs flex-shrink-0">
                  {activeScannedCopy.inventoryNumber.split("-")[0] || "INV"}
                </div>
                <div>
                  <span className="font-mono font-bold text-[#D8C9EF] text-xs">
                    {activeScannedCopy.inventoryNumber}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#FFFFFF]">
                    {activeScannedCopy.bookTitle}
                  </h3>
                  <p className="text-xs text-[#D8C9EF]/80">{activeScannedCopy.bookAuthor}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-1 bg-[#24123F] border border-[#59358C] text-[#D8C9EF]">
                  {activeScannedCopy.shelfLocation}
                </span>
                <span
                  className={`px-2.5 py-1 font-bold ${
                    activeScannedCopy.auditStatus === "Yoxlanılıb"
                      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/40"
                      : "bg-amber-500/20 text-amber-200 border border-amber-400/40"
                  }`}
                >
                  {activeScannedCopy.auditStatus === "Yoxlanılıb" ? "Yoxlanılıb" : "Yoxlama gözləyir"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleVerifyInPlace(activeScannedCopy)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-[#FFFFFF] font-bold text-xs transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Rəfdədir / Yoxlandı</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsChangingShelf(!isChangingShelf);
                  setIsChangingCondition(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#24123F] hover:bg-[#59358C] border border-[#59358C] text-[#FFFFFF] font-semibold text-xs transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#D8C9EF]" />
                <span>Rəf yerini dəyiş</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsChangingCondition(!isChangingCondition);
                  setIsChangingShelf(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#24123F] hover:bg-[#59358C] border border-[#59358C] text-[#FFFFFF] font-semibold text-xs transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#D8C9EF]" />
                <span>Vəziyyəti yenilə ({activeScannedCopy.condition})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (confirm(`"${activeScannedCopy.inventoryNumber}" nüsxəsini İTMİŞ elan etmək istəyirsiniz?`)) {
                    handleSaveCondition(activeScannedCopy, "İtmiş");
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700/40 hover:bg-rose-700/60 border border-rose-400/40 text-rose-200 font-semibold text-xs transition-colors ml-auto"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>İtmiş elan et</span>
              </button>
            </div>

            {isChangingShelf && (
              <div className="p-3.5 bg-[#24123F] border border-[#59358C] flex items-center gap-2 text-xs">
                <MapPin className="w-4 h-4 text-[#D8C9EF] flex-shrink-0" />
                <input
                  type="text"
                  value={newShelfLocation}
                  onChange={(e) => setNewShelfLocation(e.target.value)}
                  placeholder="Yeni rəf ünvanı (Məs: Zal 1, Rəf B-2)..."
                  className="flex-1 px-3 py-1.5 bg-[#38205C] border border-[#7651B5] text-[#FFFFFF] focus:outline-none placeholder-[#A88BD7] text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleSaveShelf(activeScannedCopy)}
                  className="px-3 py-1.5 bg-[#7651B5] hover:bg-[#59358C] text-[#FFFFFF] font-bold text-xs"
                >
                  Təsdiq et
                </button>
              </div>
            )}

            {isChangingCondition && (
              <div className="p-3.5 bg-[#24123F] border border-[#59358C] flex items-center gap-2 text-xs">
                <span className="text-[#D8C9EF] font-medium">Yeni vəziyyət:</span>
                <select
                  value={newCondition}
                  onChange={(e) => setNewCondition(e.target.value as CopyCondition)}
                  className="px-3 py-1.5 bg-[#38205C] border border-[#7651B5] text-[#FFFFFF] focus:outline-none text-xs"
                >
                  <option value="Əla">Əla vəziyyətdə</option>
                  <option value="Yaxşı">Yaxşı vəziyyətdə</option>
                  <option value="Təmirə ehtiyac var">Təmirə ehtiyac var</option>
                  <option value="Yararsız">Yararsız</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleSaveCondition(activeScannedCopy)}
                  className="px-3 py-1.5 bg-[#7651B5] hover:bg-[#59358C] text-[#FFFFFF] font-bold text-xs"
                >
                  Yadda saxla
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Shelf Audit List */}
      <div className="space-y-4">
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#21172D] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#59358C]" />
              Rəf Üzrə Faktiki Yoxlama Siyahısı
            </h3>
            <p className="text-xs text-[#756B82] mt-0.5">
              Seçilmiş rəfdə olmalı olan bütün fiziki nüsxələr və audit nəticələri
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedShelf}
              onChange={(e) => setSelectedShelf(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] font-semibold focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Rəflər</option>
              {shelfList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value as any)}
              className="px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] font-semibold focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün audit statusları</option>
              <option value="verified">Yoxlanılıb</option>
              <option value="pending">Gözləyir</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
            Nüsxələr yüklənir...
          </div>
        ) : filteredAuditCopies.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-8 text-center text-[#756B82] text-xs">
            Seçilmiş rəf və ya filtrə uyğun nüsxə tapılmadı.
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E9E1F1] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F4FC] border-b border-[#E9E1F1] text-[10px] font-bold text-[#756B82] uppercase tracking-wider">
                    <th className="py-3.5 px-4">İnventar №</th>
                    <th className="py-3.5 px-4">Kitabın Adı və Müəllif</th>
                    <th className="py-3.5 px-4">Rəf Yeri</th>
                    <th className="py-3.5 px-4">Fiziki Vəziyyəti</th>
                    <th className="py-3.5 px-4">Son Yoxlama</th>
                    <th className="py-3.5 px-4 text-center">Audit Statusu</th>
                    <th className="py-3.5 px-4 text-right">Təsdiq</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E1F1]">
                  {filteredAuditCopies.map((copy) => {
                    const isVerified = copy.auditStatus === "Yoxlanılıb";
                    return (
                      <tr key={copy.id} className="hover:bg-[#F7F4FC]/60 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-[#24123F] bg-[#F7F4FC] px-2 py-0.5 border border-[#D8C9EF] text-xs">
                            {copy.inventoryNumber}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#21172D] block truncate max-w-xs">
                            {copy.bookTitle}
                          </div>
                          <span className="text-[11px] text-[#756B82] block">
                            {copy.bookAuthor}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#21172D] font-medium">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                            <span>{copy.shelfLocation}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#E9E1F1]">
                            {copy.condition}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[#756B82]">
                          {copy.lastAuditDate || "Yoxlanılmayıb"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Yoxlanılıb
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold bg-[#F7F4FC] text-[#756B82] border border-[#E9E1F1]">
                              <Clock className="w-3 h-3" />
                              Gözləyir
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleVerifyInPlace(copy)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-emerald-700 hover:text-[#FFFFFF] bg-emerald-50 hover:bg-emerald-600 border border-emerald-200 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Təsdiqlə</span>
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
      </div>

      {/* Audit History */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[#E9E1F1]">
          <h3 className="font-display text-sm font-bold text-[#21172D] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#59358C]" />
            Son İnventar Yoxlanışı Tarixçəsi
          </h3>
          <span className="text-xs text-[#756B82]">{auditHistory.length} qeyd</span>
        </div>

        {auditHistory.length === 0 ? (
          <p className="text-xs text-[#756B82] py-4 text-center">
            Hələlik inventar audit tarixçəsi qeydə alınmayıb.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F4FC] border-b border-[#E9E1F1] text-[10px] font-bold text-[#756B82] uppercase">
                  <th className="py-2.5 px-3">İnventar №</th>
                  <th className="py-2.5 px-3">Kitab</th>
                  <th className="py-2.5 px-3">Rəf</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Vəziyyət</th>
                  <th className="py-2.5 px-3 text-right">Tarix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {auditHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F4FC]/60">
                    <td className="py-2 px-3 font-mono font-bold text-[#24123F]">
                      {item.inventoryNumber}
                    </td>
                    <td className="py-2 px-3 font-medium text-[#21172D] truncate max-w-xs">
                      {item.bookTitle}
                    </td>
                    <td className="py-2 px-3 text-[#756B82]">{item.shelfLocation}</td>
                    <td className="py-2 px-3">{item.newStatus}</td>
                    <td className="py-2 px-3">{item.newCondition}</td>
                    <td className="py-2 px-3 text-right font-mono text-[#756B82]">
                      {item.verifiedAtDisplay}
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
