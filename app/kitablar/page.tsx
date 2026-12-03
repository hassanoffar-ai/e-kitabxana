"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  BookX,
  RefreshCw,
} from "lucide-react";
import { Book, getBooks } from "@/services/books-service";
import { AddBookModal } from "@/components/books/add-book-modal";
import { ViewBookModal } from "@/components/books/view-book-modal";
import { DeleteBookDialog } from "@/components/books/delete-book-dialog";

export default function KitablarPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [viewingBook, setViewingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const fetchBooks = async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const data = await getBooks();
      setBooks(data);
    } catch (err) {
      console.error("Kitablar yüklənərkən xəta:", err);
    } finally {
      setIsRefreshing(false);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks(false);
    const handleUpdate = () => fetchBooks(false);
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const filteredBooks = useMemo(() => {
    setCurrentPage(1);
    return books.filter((book) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        (book.isbn && book.isbn.toLowerCase().includes(query)) ||
        (book.udk && book.udk.toLowerCase().includes(query));

      const matchesCategory =
        selectedCategory === "all" || book.category === selectedCategory;

      const matchesLanguage =
        selectedLanguage === "all" || book.language === selectedLanguage;

      return matchesSearch && matchesCategory && matchesLanguage;
    });
  }, [books, searchQuery, selectedCategory, selectedLanguage]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / pageSize));
  const paginatedBooks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBooks.slice(start, start + pageSize);
  }, [filteredBooks, currentPage]);

  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    books.forEach((b) => {
      if (b.category) set.add(b.category);
    });
    return Array.from(set);
  }, [books]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Kitab Reyestri
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Kitab Fondu
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {books.length} adda kitab
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Lənkəran Dövlət Peşə Təhsil Mərkəzinin əsas kitab fondu və biblioqrafik uçotu
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchBooks(true)}
            disabled={isRefreshing || isLoading}
            title="Məlumatları yenilə"
            className="p-2.5 border border-[#E9E1F1] bg-[#FFFFFF] text-[#756B82] hover:text-[#24123F] hover:bg-[#F7F4FC] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#59358C]" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingBook(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Kitab Əlavə Et</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Axtarış: Kitabın adı, Müəllif, ISBN və ya UDK..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
            >
              <option value="all">Bütün Kateqoriyalar</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
            >
              <option value="all">Bütün Dillər</option>
              <option value="Azərbaycan">Azərbaycan dili</option>
              <option value="Rus">Rus dili</option>
              <option value="İngilis">İngilis dili</option>
              <option value="Türk">Türk dili</option>
              <option value="Digər">Digər dillər</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Göstərilir: <strong className="text-[#21172D]">{filteredBooks.length}</strong> / {books.length} kitab
          </span>
          {(searchQuery || selectedCategory !== "all" || selectedLanguage !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedLanguage("all");
              }}
              className="text-[#59358C] hover:underline font-semibold"
            >
              Bütün filtrləri sıfırla
            </button>
          )}
        </div>
      </div>

      {/* Data Table or Empty State */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Kitab fondu yüklənir...
        </div>
      ) : books.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-8 sm:p-14 text-center flex flex-col items-center justify-center min-h-[360px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Kitab fondunda hələ heç bir nəşr qeydə alınmayıb
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Mərkəzin kitabxana fonduna yeni dərsliklər, texniki ədəbiyyat və bədii nəşrlər əlavə edərək inventar uçotuna başlayın.
          </p>
          <button
            onClick={() => {
              setEditingBook(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>İlk kitabı əlavə et</span>
          </button>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <BookX className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarış parametrlərinə uyğun kitab tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Açar sözləri dəyişərək və ya kateqoriya/dil filtrlərini sıfırlayaraq yenidən yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setSelectedLanguage("all");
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
                  <th className="py-3.5 px-4">Kitabın Adı və Müəllif</th>
                  <th className="py-3.5 px-4">ISBN / UDK</th>
                  <th className="py-3.5 px-4">Kateqoriya</th>
                  <th className="py-3.5 px-4">Nəşriyyat / İl</th>
                  <th className="py-3.5 px-4 text-center">Nüsxə (Cəmi / Hazır)</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Əməliyyatlar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1F1]">
                {paginatedBooks.map((book) => {
                  const isAvailable = book.availableCount > 0;
                  return (
                    <tr key={book.id} className="hover:bg-[#F7F4FC]/60 transition-colors group">
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-3 max-w-sm">
                          <div className="w-8 h-8 bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF] flex items-center justify-center flex-shrink-0 mt-0.5">
                            <BookOpen className="w-4 h-4" />
                          </div>
                          <div>
                            <span
                              className="font-bold text-[#21172D] line-clamp-1 group-hover:text-[#59358C] transition-colors cursor-pointer"
                              onClick={() => setViewingBook(book)}
                            >
                              {book.title}
                            </span>
                            <span className="text-[11px] text-[#756B82] block">
                              {book.author}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-[#21172D]">
                        <div>{book.isbn || "—"}</div>
                        <div className="text-[#756B82] text-[10px]">{book.udk || ""}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-[#F7F4FC] text-[#59358C] border border-[#E9E1F1] max-w-[160px] truncate">
                          {book.category}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-[#756B82]">
                        <div className="text-[#21172D]">{book.publisher || "—"}</div>
                        <div className="text-[10px]">
                          {book.year ? `${book.year} il` : ""}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-[#21172D]">{book.copiesCount}</span>
                        <span className="text-[#756B82] mx-1">/</span>
                        <span className={`font-bold ${isAvailable ? "text-emerald-700" : "text-rose-700"}`}>
                          {book.availableCount}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {isAvailable ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Fondda var
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Bitib
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewingBook(book)}
                            title="Baxış"
                            className="p-1.5 text-[#756B82] hover:text-[#59358C] hover:bg-[#F7F4FC] transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingBook(book);
                              setIsAddModalOpen(true);
                            }}
                            title="Redaktə et"
                            className="p-1.5 text-[#756B82] hover:text-[#24123F] hover:bg-[#F7F4FC] transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingBook(book)}
                            title="Sil"
                            className="p-1.5 text-[#756B82] hover:text-rose-700 hover:bg-rose-50 transition-colors"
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
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#E9E1F1] flex items-center justify-between text-xs text-[#756B82] bg-[#F7F4FC]">
              <span>
                Səhifə <strong className="text-[#21172D]">{currentPage}</strong> / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 border border-[#E9E1F1] bg-[#FFFFFF] text-[#21172D] hover:bg-[#D8C9EF]/30 disabled:opacity-40"
                >
                  Əvvəlki
                </button>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 border border-[#E9E1F1] bg-[#FFFFFF] text-[#21172D] hover:bg-[#D8C9EF]/30 disabled:opacity-40"
                >
                  Növbəti
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <AddBookModal
        isOpen={isAddModalOpen}
        editBook={editingBook}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingBook(null);
        }}
        onSuccess={fetchBooks}
      />

      <ViewBookModal
        isOpen={Boolean(viewingBook)}
        book={viewingBook}
        onClose={() => setViewingBook(null)}
        onEdit={(book) => {
          setEditingBook(book);
          setIsAddModalOpen(true);
        }}
      />

      <DeleteBookDialog
        isOpen={Boolean(deletingBook)}
        book={deletingBook}
        onClose={() => setDeletingBook(null)}
        onSuccess={fetchBooks}
      />
    </div>
  );
}
