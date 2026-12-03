"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  BookX,
  Compass,
  Edit2,
  Trash2,
} from "lucide-react";
import { Book, getBooks } from "@/services/books-service";
import { ViewBookModal } from "@/components/books/view-book-modal";
import { AddBookModal } from "@/components/books/add-book-modal";
import { DeleteBookDialog } from "@/components/books/delete-book-dialog";
import { useAuth } from "@/lib/auth-context";

const SPINE_BARS = ["bg-[#24123F]", "bg-[#38205C]", "bg-[#59358C]", "bg-[#7651B5]"];

export default function KataloqPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [mainQuery, setMainQuery] = useState("");
  const [authorQuery, setAuthorQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [yearQuery, setYearQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  const [viewingBook, setViewingBook] = useState<Book | null>(null);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const { canManage } = useAuth();
  const isLibrarian = canManage;

  const fetchBooks = async () => {
    setIsLoading(true);
    try {
      const data = await getBooks();
      setBooks(data);
    } catch (err) {
      console.error("Kataloq yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const qParam = new URLSearchParams(window.location.search).get("q");
      if (qParam) {
        setMainQuery(qParam);
      }
    }
    fetchBooks();

    const handleUpdate = () => fetchBooks();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    books.forEach((b) => {
      if (b.category) set.add(b.category);
    });
    return Array.from(set);
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((b) => {
      const q = mainQuery.toLowerCase().trim();
      const matchesMain =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.description && b.description.toLowerCase().includes(q)) ||
        (b.isbn && b.isbn.toLowerCase().includes(q));

      const matchesAuthor =
        !authorQuery || b.author.toLowerCase().includes(authorQuery.toLowerCase().trim());

      const matchesCategory =
        categoryFilter === "all" || b.category === categoryFilter;

      const matchesYear =
        !yearQuery || (b.year && String(b.year).includes(yearQuery.trim()));

      const matchesAvailable = !onlyAvailable || b.availableCount > 0;

      return (
        matchesMain &&
        matchesAuthor &&
        matchesCategory &&
        matchesYear &&
        matchesAvailable
      );
    });
  }, [books, mainQuery, authorQuery, categoryFilter, yearQuery, onlyAvailable]);

  const resetAllFilters = () => {
    setMainQuery("");
    setAuthorQuery("");
    setCategoryFilter("all");
    setYearQuery("");
    setOnlyAvailable(false);
  };

  const hasActiveFilters =
    Boolean(mainQuery) ||
    Boolean(authorQuery) ||
    categoryFilter !== "all" ||
    Boolean(yearQuery) ||
    onlyAvailable;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-[#24123F] text-[#FFFFFF] p-6 sm:p-9 border border-[#38205C] relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#38205C] border border-[#59358C] text-[#D8C9EF] text-[11px] font-bold uppercase tracking-[0.14em]">
            <Compass className="w-3.5 h-3.5 text-[#A88BD7]" />
            <span>E-KİTABXANA • Elektron Kataloq</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
            Elektron Kitabxana Kataloqu
          </h1>
          <p className="text-xs sm:text-sm text-[#D8C9EF]/85 leading-relaxed">
            Lənkəran Dövlət Peşə Təhsil Mərkəzinin fonduna aid nəşrləri axtarın, rəf ünvanlarını dəqiqləşdirin və fiziki nüsxələrin mövcudluğunu yoxlayın.
          </p>

          <div className="pt-2">
            <div className="relative flex items-center">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#756B82]">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={mainQuery}
                onChange={(e) => setMainQuery(e.target.value)}
                placeholder="Kitab adı, müəllif, mövzu və ya açar sözlər daxil edin..."
                className="w-full pl-12 pr-28 py-3.5 text-sm bg-[#FFFFFF] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:ring-2 focus:ring-[#A88BD7]"
              />
              <button
                onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                className="absolute right-2 px-3 py-2 text-xs font-bold text-[#24123F] bg-[#F7F4FC] hover:bg-[#D8C9EF]/50 border border-[#E9E1F1] transition-colors flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#59358C]" />
                <span className="hidden sm:inline">Filtrlər</span>
                {isAdvancedOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {isAdvancedOpen && (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-5 space-y-4 animate-fade-up">
          <div className="flex items-center justify-between pb-2 border-b border-[#E9E1F1]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#21172D] flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#59358C]" />
              Təkmil Axtarış Filtrləri
            </h3>
            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                className="text-xs text-[#59358C] hover:underline font-semibold"
              >
                Filtrləri sıfırla
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-[#756B82] uppercase tracking-wider mb-1">
                Müəllifə görə
              </label>
              <input
                type="text"
                value={authorQuery}
                onChange={(e) => setAuthorQuery(e.target.value)}
                placeholder="Müəllif adı..."
                className="w-full px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#756B82] uppercase tracking-wider mb-1">
                Kateqoriya / Sahə
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
              >
                <option value="all">Bütün sahələr</option>
                {categoriesList.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#756B82] uppercase tracking-wider mb-1">
                Nəşr İli
              </label>
              <input
                type="text"
                value={yearQuery}
                onChange={(e) => setYearQuery(e.target.value)}
                placeholder="Məs: 2023"
                className="w-full px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] font-mono"
              />
            </div>

            <div className="flex items-center sm:pt-5">
              <label className="relative flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-4 h-4 accent-[#59358C]"
                />
                <span className="text-xs font-semibold text-[#21172D]">
                  Yalnız rəfdə mövcud olanlar
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#756B82] px-1">
        <span>
          Kataloqda tapıldı: <strong className="text-[#21172D]">{filteredBooks.length}</strong> nəşr
        </span>
        {hasActiveFilters && (
          <button
            onClick={resetAllFilters}
            className="text-[#59358C] hover:underline font-semibold"
          >
            Axtarışı təmizlə
          </button>
        )}
      </div>

      {/* Editorial Catalog Index */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Elektron kataloq yüklənir...
        </div>
      ) : books.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <Compass className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Elektron kataloqda hələ heç bir kitab qeydiyyatı yoxdur
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed">
            Kitabxanaçı tərəfindən &ldquo;Kitab fondu&rdquo; bölməsindən yeni nəşrlər əlavə edildikdə, onlar dərhal bu kataloqda axtarış üçün aktivləşəcəkdir.
          </p>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <BookX className="w-8 h-8 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarış parametrlərinə uyğun nəşr tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Açar sözləri dəyişərək və ya tətbiq olunmuş filtrləri sıfırlayaraq yenidən cəhd edin.
          </p>
          <button
            onClick={resetAllFilters}
            className="px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] transition-colors"
          >
            Bütün filtrləri sıfırla
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] divide-y divide-[#E9E1F1]">
          {filteredBooks.map((book, idx) => {
            const isAvailable = book.availableCount > 0;
            return (
              <div
                key={book.id}
                className="p-5 sm:p-6 hover:bg-[#F7F4FC]/70 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-4 items-center group"
              >
                <div className="lg:col-span-6 flex items-start gap-4 min-w-0">
                  <div
                    className={`w-1.5 self-stretch min-h-[56px] flex-shrink-0 ${
                      SPINE_BARS[idx % SPINE_BARS.length]
                    }`}
                  />
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7651B5] block">
                      {book.category}
                    </span>
                    <h3
                      onClick={() => setViewingBook(book)}
                      className="font-display text-base sm:text-lg font-bold text-[#21172D] group-hover:text-[#59358C] transition-colors cursor-pointer"
                      title={book.title}
                    >
                      {book.title}
                    </h3>
                    <p className="text-xs text-[#756B82]">
                      {book.author}
                      {book.language ? ` • ${book.language}` : ""}
                      {book.year ? ` • ${book.year}` : ""}
                      {book.pages ? ` • ${book.pages} səh.` : ""}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-3 flex flex-wrap lg:flex-col gap-2 text-xs">
                  <div className="inline-flex items-center gap-1.5 text-[#21172D] font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                    <span>{book.initialShelf}</span>
                  </div>
                  {isAvailable ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 w-fit">
                      {book.availableCount} nüsxə hazır
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 w-fit">
                      Oxucuda / Bitib
                    </span>
                  )}
                </div>

                <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-2">
                  <button
                    onClick={() => setViewingBook(book)}
                    className="px-3.5 py-1.5 text-xs font-bold text-[#59358C] border border-[#D8C9EF] hover:bg-[#F7F4FC] transition-colors"
                  >
                    Detallar
                  </button>

                  {isLibrarian && (
                    <div className="flex items-center gap-1 border-l border-[#E9E1F1] pl-2">
                      <button
                        onClick={() => {
                          setEditingBook(book);
                          setIsEditModalOpen(true);
                        }}
                        title="Redaktə et"
                        className="p-1.5 text-[#756B82] hover:text-[#59358C] hover:bg-[#F7F4FC] transition-colors"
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
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ViewBookModal
        isOpen={Boolean(viewingBook)}
        book={viewingBook}
        onClose={() => setViewingBook(null)}
        onEdit={
          isLibrarian
            ? (book) => {
                setEditingBook(book);
                setIsEditModalOpen(true);
              }
            : undefined
        }
      />

      <AddBookModal
        isOpen={isEditModalOpen}
        editBook={editingBook}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingBook(null);
        }}
        onSuccess={fetchBooks}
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
