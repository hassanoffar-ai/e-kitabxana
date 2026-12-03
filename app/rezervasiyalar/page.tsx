"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  BookmarkCheck,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
} from "lucide-react";
import {
  Reservation,
  getReservations,
  updateReservationStatus,
} from "@/services/circulation-service";
import { getCopies, BookCopy } from "@/services/books-service";
import { AddReservationModal } from "@/components/reservations/add-reservation-modal";

export default function RezervasiyalarPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [availableCopies, setAvailableCopies] = useState<BookCopy[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [resData, copiesData] = await Promise.all([
        getReservations(),
        getCopies(),
      ]);
      setReservations(resData);
      setAvailableCopies(copiesData.filter((c) => c.status === "Fondda"));
    } catch (err) {
      console.error("Rezervasiyalar yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handleUpdate = () => fetchData();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        r.readerName.toLowerCase().includes(q) ||
        r.readerTicket.toLowerCase().includes(q) ||
        r.bookTitle.toLowerCase().includes(q) ||
        r.bookAuthor.toLowerCase().includes(q);

      const matchesStatus = selectedStatus === "all" || r.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [reservations, searchQuery, selectedStatus]);

  const handleAssignCopy = async (res: Reservation) => {
    const matchingCopy = availableCopies.find((c) => c.bookId === res.bookId);
    if (!matchingCopy) {
      alert("Hazırda bu kitab üçün fondda boş nüsxə yoxdur. Kitab qaytarıldıqda dərhal təxsis edə bilərsiniz.");
      return;
    }

    try {
      await updateReservationStatus(res.id, "Nüsxə ayrıldı", {
        copyId: matchingCopy.id,
        inventoryNumber: matchingCopy.inventoryNumber,
      });
      fetchData();
    } catch (err) {
      console.error("Nüsxə təxsis edilərkən xəta:", err);
    }
  };

  const handleCancelReservation = async (res: Reservation) => {
    if (confirm(`"${res.readerName}" adlı oxucunun "${res.bookTitle}" rezervasiyasını ləğv etmək istəyirsiniz?`)) {
      await updateReservationStatus(res.id, "Ləğv edildi");
      fetchData();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Növbə İdarəetməsi
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Rezervasiyalar və Növbə
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {reservations.length} rezervasiya
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Oxucuların sifarişləri, növbə sıraları və fonda qayıdan nüsxələrin təxsis olunması
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Rezervasiya</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Axtarış: Oxucu adı və ya Kitab adı..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Statuslar</option>
              <option value="Gözləyir">Gözləyir</option>
              <option value="Nüsxə ayrıldı">Nüsxə ayrıldı</option>
              <option value="Ləğv edildi">Ləğv edildi</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Göstərilir: <strong className="text-[#21172D]">{filteredReservations.length}</strong> / {reservations.length} rezervasiya
          </span>
          {(searchQuery || selectedStatus !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedStatus("all");
              }}
              className="text-[#59358C] hover:underline font-semibold"
            >
              Axtarışı təmizlə
            </button>
          )}
        </div>
      </div>

      {/* Table or Empty State */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Rezervasiyalar yüklənir...
        </div>
      ) : reservations.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <BookmarkCheck className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Hazırda heç bir aktiv rezervasiya qeydiyyatı yoxdur
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Oxucular fondda bitmiş və ya istiqrazda olan kitabları əvvəlcədən sifariş edə bilər. Nüsxə fonda qayıtdıqda növbəyə əsasən təxsis edilir.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>İlk rezervasiyanı yarat</span>
          </button>
        </div>
      ) : filteredReservations.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <Search className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarışa uyğun rezervasiya tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Açar sözləri və ya tətbiq olunmuş status filtrini yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedStatus("all");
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
                  <th className="py-3.5 px-4 text-center">Növbə №</th>
                  <th className="py-3.5 px-4">Oxucu</th>
                  <th className="py-3.5 px-4">Kitabın Adı</th>
                  <th className="py-3.5 px-4">Sifariş Tarixi</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {filteredReservations.map((res) => {
                  const hasCopyInStock = availableCopies.some((c) => c.bookId === res.bookId);

                  return (
                    <tr key={res.id} className="hover:bg-[#F7F4FC]/60 transition-colors">
                      <td className="py-3 px-4 text-center">
                        <span className="font-mono font-bold text-xs text-[#24123F] bg-[#F7F4FC] px-2.5 py-0.5 border border-[#D8C9EF]">
                          #{res.queuePosition}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-[#21172D]">{res.readerName}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="max-w-xs">
                          <span className="font-bold text-[#21172D] block truncate">
                            {res.bookTitle}
                          </span>
                          <span className="text-[11px] text-[#756B82] block truncate">
                            {res.bookAuthor}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[#756B82]">{res.reservedDate}</td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold ${
                            res.status === "Nüsxə ayrıldı"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : res.status === "Gözləyir"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-[#F7F4FC] text-[#756B82] border border-[#E9E1F1]"
                          }`}
                        >
                          {res.status}
                        </span>

                        {res.assignedInventoryNumber && (
                          <div className="font-mono text-[10px] text-[#59358C] mt-0.5 font-bold">
                            {res.assignedInventoryNumber}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {res.status === "Gözləyir" && (
                            <>
                              <button
                                onClick={() => handleAssignCopy(res)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold transition-colors ${
                                  hasCopyInStock
                                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                    : "bg-[#F7F4FC] text-[#756B82] border border-[#E9E1F1]"
                                }`}
                                title={hasCopyInStock ? "Fonda qayıtmış nüsxəni təxsis et" : "Fondda boş nüsxə yoxdur"}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Təxsis Et</span>
                              </button>
                              <button
                                onClick={() => handleCancelReservation(res)}
                                className="p-1 text-[#756B82] hover:text-rose-700 hover:bg-rose-50"
                                title="Rezervasiyanı ləğv et"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          {res.status === "Nüsxə ayrıldı" && (
                            <Link
                              href={`/verilme?readerId=${res.readerId}&copyId=${res.assignedCopyId}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs font-bold transition-colors"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span>İstiqraza Çıxar</span>
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddReservationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchData}
      />
    </div>
  );
}
