"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  UserX,
  BookOpen,
  Clock,
} from "lucide-react";
import {
  Reader,
  getReaders,
  deleteReader,
  updateReader,
  getLoans,
  Loan,
  isReaderPending,
  isReaderActive,
  isReaderBlocked,
} from "@/services/circulation-service";
import { AddReaderModal } from "@/components/readers/add-reader-modal";
import { ViewReaderModal } from "@/components/readers/view-reader-modal";

export default function OxucularPage() {
  const [readers, setReaders] = useState<Reader[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingReader, setEditingReader] = useState<Reader | null>(null);
  const [viewingReader, setViewingReader] = useState<Reader | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [rData, lData] = await Promise.all([getReaders(), getLoans()]);
      setReaders(rData);
      setLoans(lData);
    } catch (err) {
      console.error("Oxucular yüklənərkən xəta:", err);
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

  const readerActiveBookCount = useMemo(() => {
    const map: Record<string, number> = {};
    loans.forEach((loan) => {
      if (loan.status === "Aktiv" || loan.status === "Gecikib") {
        map[loan.readerId] = (map[loan.readerId] || 0) + 1;
      }
    });
    return map;
  }, [loans]);

  const pendingCount = useMemo(() => {
    return readers.filter((r) => isReaderPending(r.status)).length;
  }, [readers]);

  const filteredReaders = useMemo(() => {
    return readers.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const fullName = `${r.firstName} ${r.lastName} ${r.fatherName || ""}`.toLowerCase();
      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        r.ticketNumber?.toLowerCase().includes(q) ||
        r.department?.toLowerCase().includes(q) ||
        r.phone?.toLowerCase().includes(q);

      const matchesCat = selectedCategory === "all" || r.category === selectedCategory;
      let matchesStatus = true;
      if (selectedStatus === "pending") {
        matchesStatus = isReaderPending(r.status);
      } else if (selectedStatus === "active" || selectedStatus === "Aktiv") {
        matchesStatus = isReaderActive(r.status);
      } else if (selectedStatus === "blocked" || selectedStatus === "Bloklanıb") {
        matchesStatus = isReaderBlocked(r.status);
      } else if (selectedStatus === "Borclu") {
        matchesStatus = r.status === "Borclu";
      }

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [readers, searchQuery, selectedCategory, selectedStatus]);

  const handleApprove = async (reader: Reader) => {
    try {
      await updateReader(reader.id, { status: "active" });
      fetchData();
    } catch (err) {
      console.error("Oxucu təsdiqlənərkən xəta:", err);
    }
  };

  const handleDelete = async (reader: Reader) => {
    if (confirm(`"${reader.firstName} ${reader.lastName}" adlı oxucunu bazadan silmək istəyirsiniz?`)) {
      await deleteReader(reader.id);
      fetchData();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Oxucu Reyestri
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Oxucular
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {readers.length} qeydiyyat
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Lənkəran Dövlət Peşə Təhsil Mərkəzinin tələbə, müəllim və əməkdaş oxucu bazası
          </p>
        </div>

        <button
          onClick={() => {
            setEditingReader(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Oxucu Əlavə Et</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#E9E1F1]">
          <button
            onClick={() => setSelectedStatus("all")}
            className={`px-3 py-1.5 text-xs font-bold border transition-colors ${
              selectedStatus === "all"
                ? "bg-[#24123F] text-[#FFFFFF] border-[#24123F]"
                : "bg-[#F7F4FC] text-[#756B82] border-[#E9E1F1] hover:text-[#21172D]"
            }`}
          >
            Bütün Oxucular ({readers.length})
          </button>

          <button
            onClick={() => setSelectedStatus("pending")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border transition-colors ${
              selectedStatus === "pending"
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Təsdiq gözləyənlər</span>
            {pendingCount > 0 && (
              <span
                className={`px-1.5 py-0.2 text-[10px] font-black ${
                  selectedStatus === "pending"
                    ? "bg-white text-amber-800"
                    : "bg-amber-500 text-white"
                }`}
              >
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setSelectedStatus("active")}
            className={`px-3 py-1.5 text-xs font-bold border transition-colors ${
              selectedStatus === "active"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200"
            }`}
          >
            Aktiv
          </button>

          <button
            onClick={() => setSelectedStatus("blocked")}
            className={`px-3 py-1.5 text-xs font-bold border transition-colors ${
              selectedStatus === "blocked"
                ? "bg-rose-600 text-white border-rose-600"
                : "bg-rose-50 text-rose-800 hover:bg-rose-100 border-rose-200"
            }`}
          >
            Bloklanıb
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Axtarış: Ad, Soyad, Bilet №, Qrup və ya Əlaqə..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Kateqoriyalar</option>
              <option value="Tələbə">Tələbə</option>
              <option value="Müəllim">Müəllim</option>
              <option value="Əməkdaş">Əməkdaş</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Statuslar</option>
              <option value="pending">Təsdiq gözləyir ({pendingCount})</option>
              <option value="active">Aktiv</option>
              <option value="Borclu">Borclu (Gecikməsi var)</option>
              <option value="blocked">Bloklanıb</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Göstərilir: <strong className="text-[#21172D]">{filteredReaders.length}</strong> / {readers.length} oxucu
          </span>
          {(searchQuery || selectedCategory !== "all" || selectedStatus !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedStatus("all");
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
          Oxucu bazası yüklənir...
        </div>
      ) : readers.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Oxucu bazasında hələ heç bir üzv qeydiyyatdan keçməyib
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Mərkəzin tələbə və müəllim heyətini sistemə daxil edərək kitab istiqrazına başlayın.
          </p>
          <button
            onClick={() => {
              setEditingReader(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>İlk oxucunu əlavə et</span>
          </button>
        </div>
      ) : filteredReaders.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <UserX className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarışa uyğun oxucu tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Açar sözü dəyişərək və ya tətbiq olunmuş filtrləri sıfırlayaraq yenidən yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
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
                  <th className="py-3.5 px-4">Ad, Soyad və Ata Adı</th>
                  <th className="py-3.5 px-4">Kateqoriya</th>
                  <th className="py-3.5 px-4">Qrup / Şöbə</th>
                  <th className="py-3.5 px-4">Əlaqə</th>
                  <th className="py-3.5 px-4 text-center">Götürülmüş Kitab</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {filteredReaders.map((reader) => {
                  const activeBooks = readerActiveBookCount[reader.id] || 0;
                  const isNearLimit = activeBooks >= reader.maxBookLimit;

                  return (
                    <tr key={reader.id} className="hover:bg-[#F7F4FC]/60 transition-colors group">
                      <td className="py-3 px-4">
                        <span
                          onClick={() => setViewingReader(reader)}
                          className="font-bold text-[#21172D] group-hover:text-[#59358C] transition-colors cursor-pointer block"
                        >
                          {reader.firstName} {reader.lastName}
                        </span>
                        {reader.fatherName && (
                          <span className="text-[11px] text-[#756B82] block">
                            {reader.fatherName}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                          {reader.category}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-[#21172D] max-w-[180px] truncate">
                        {reader.department}
                      </td>

                      <td className="py-3 px-4 text-[#756B82]">
                        <div className="font-semibold text-[#21172D]">{reader.phone}</div>
                        {reader.email && (
                          <div className="text-[10px] text-[#756B82] truncate max-w-[150px]">
                            {reader.email}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold ${
                            activeBooks === 0
                              ? "bg-[#F7F4FC] text-[#756B82] border border-[#E9E1F1]"
                              : isNearLimit
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]"
                          }`}
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{activeBooks} / {reader.maxBookLimit}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-bold ${
                            isReaderPending(reader.status)
                              ? "bg-amber-50 text-amber-800 border border-amber-300"
                              : isReaderActive(reader.status)
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : reader.status === "Borclu"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {isReaderPending(reader.status)
                            ? "Təsdiq gözləyir"
                            : isReaderActive(reader.status)
                            ? "Aktiv"
                            : isReaderBlocked(reader.status)
                            ? "Bloklanıb"
                            : reader.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isReaderPending(reader.status) && (
                            <button
                              onClick={() => handleApprove(reader)}
                              title="Oxucunu təsdiqlə və aktiv et"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#FFFFFF] bg-emerald-600 hover:bg-emerald-700 transition-colors whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Təsdiqlə / Aktiv et</span>
                            </button>
                          )}
                          <button
                            onClick={() => setViewingReader(reader)}
                            title="Profilə və Tarixçəyə bax"
                            className="p-1.5 text-[#756B82] hover:text-[#59358C] hover:bg-[#F7F4FC]"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingReader(reader);
                              setIsAddModalOpen(true);
                            }}
                            title="Redaktə et"
                            className="p-1.5 text-[#756B82] hover:text-[#24123F] hover:bg-[#F7F4FC]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(reader)}
                            title="Sil"
                            className="p-1.5 text-[#756B82] hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      <AddReaderModal
        isOpen={isAddModalOpen}
        editReader={editingReader}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingReader(null);
        }}
        onSuccess={fetchData}
      />

      <ViewReaderModal
        isOpen={Boolean(viewingReader)}
        reader={viewingReader}
        onClose={() => setViewingReader(null)}
        onEdit={(r) => {
          setEditingReader(r);
          setIsAddModalOpen(true);
        }}
      />
    </div>
  );
}
