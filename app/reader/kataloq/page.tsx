"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  BookOpen,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Calendar,
  Hash,
  BookX,
  LogOut,
  GraduationCap,
  Briefcase,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Book, getBooks } from "@/services/books-service";
import { ViewBookModal } from "@/components/books/view-book-modal";
import { useAuth } from "@/lib/auth-context";
import { getStoredReaderSession, verifyReaderSession } from "@/services/reader-auth-service";

const SPINE_BARS = ["bg-[#24123F]", "bg-[#38205C]", "bg-[#59358C]", "bg-[#7651B5]"];

function ReaderCatalogContent() {
  const router = useRouter();
  const { user, profile, isLoading: isAuthLoading, logout } = useAuth();
  const [readerChecked, setReaderChecked] = useState(false);
  const [hasReaderSession, setHasReaderSession] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [viewingBook, setViewingBook] = useState<Book | null>(null);

  useEffect(() => {
    verifyReaderSession()
      .then((s) => setHasReaderSession(Boolean(s || getStoredReaderSession())))
      .finally(() => setReaderChecked(true));
  }, []);

  useEffect(() => {
    if (!isAuthLoading && readerChecked && !user && !hasReaderSession) {
      router.push("/");
    }
  }, [user, hasReaderSession, isAuthLoading, readerChecked, router]);

  const loadBooks = async () => {
    setIsLoading(true);
    try {
      const data = await getBooks();
      setBooks(data);
    } catch (err) {
      console.error("Kitablar yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
    const handleUpdate = () => loadBooks();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const categories = useMemo(() => {
    const found = books.map((b) => b.category).filter(Boolean);
    return Array.from(new Set(found));
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const titleMatch = book.title.toLowerCase().includes(q);
        const authorMatch = book.author.toLowerCase().includes(q);
        const categoryMatch = book.category.toLowerCase().includes(q);
        const isbnMatch = (book.isbn || "").toLowerCase().includes(q);
        const udkMatch = (book.udk || "").toLowerCase().includes(q);
        if (!titleMatch && !authorMatch && !categoryMatch && !isbnMatch && !udkMatch) {
          return false;
        }
      }
      if (selectedCategory !== "all" && book.category !== selectedCategory) return false;
      if (onlyAvailable && book.availableCount <= 0) return false;
      return true;
    });
  }, [books, searchQuery, selectedCategory, onlyAvailable]);

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E9E1F1] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/reader"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#24123F] bg-[#F7F4FC] hover:bg-[#D8C9EF]/40 border border-[#E9E1F1] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Şəxsi Kabinet</span>
          </Link>

          <div className="h-5 w-px bg-[#E9E1F1]" />

          <BrandLogo variant="dark" size="sm" />
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-[#21172D]">
              {profile?.firstName} {profile?.lastName}
            </span>
            <span className="inline-flex items-center gap-1 justify-end text-[10px] text-[#59358C] font-semibold">
              {profile?.category === "Müəllim" ? (
                <Briefcase className="w-3 h-3" />
              ) : (
                <GraduationCap className="w-3 h-3" />
              )}
              <span>{profile?.category || "Tələbə"}</span>
            </span>
          </div>

          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Çıxış</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="bg-[#24123F] text-[#FFFFFF] p-6 sm:p-8 border border-[#38205C]">
          <div className="max-w-2xl space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF] block">
              E-KİTABXANA • Elektron Fond Axtarışı
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Kitab Fondunu Axtarın
            </h1>
            <p className="text-xs sm:text-sm text-[#D8C9EF]/85">
              Lənkəran Dövlət Peşə Təhsil Mərkəzinin kitabxanasında mövcud olan dərsliklər, nüsxələr və rəf ünvanları.
            </p>

            <div className="pt-2 relative">
              <Search className="w-5 h-5 text-[#756B82] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Kitabın adı, müəllif, kateqoriya və ya ISBN nömrəsi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-16 py-3.5 bg-[#FFFFFF] text-[#21172D] placeholder-[#756B82] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#A88BD7]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-xs font-semibold text-[#59358C]"
                >
                  Təmizlə
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`px-3 py-1.5 text-xs font-bold border transition-all ${
                  selectedCategory === "all"
                    ? "bg-[#24123F] text-[#FFFFFF] border-[#24123F]"
                    : "bg-[#F7F4FC] text-[#756B82] border-[#E9E1F1] hover:text-[#21172D]"
                }`}
              >
                Bütün kateqoriyalar ({books.length})
              </button>

              {categories.map((cat) => {
                const count = books.filter((b) => b.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-bold border transition-all ${
                      selectedCategory === cat
                        ? "bg-[#59358C] text-[#FFFFFF] border-[#59358C]"
                        : "bg-[#F7F4FC] text-[#756B82] border-[#E9E1F1] hover:text-[#21172D]"
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#21172D] select-none">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#59358C]"
              />
              <span>Yalnız fondda mövcud olanlar</span>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-[#756B82] px-1">
          <span>Tapılan nəşrlər: {filteredBooks.length} kitab</span>
          {searchQuery && (
            <span>
              Sorğu: <span className="text-[#21172D]">&ldquo;{searchQuery}&rdquo;</span>
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-16 bg-[#FFFFFF] border border-[#E9E1F1]">
            <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-[#756B82] font-medium">Kitab fondu yüklənir...</p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-16 px-4 bg-[#FFFFFF] border border-dashed border-[#D8C9EF]">
            <BookX className="w-8 h-8 text-[#7651B5] mx-auto mb-3" />
            <h3 className="font-display text-base font-bold text-[#21172D]">Uyğun kitab tapılmadı</h3>
            <p className="text-xs text-[#756B82] max-w-md mx-auto mt-1">
              Axtarış sözünü dəyişərək və ya kateqoriya filtrini sıfırlayaraq yenidən cəhd edin.
            </p>
            {(searchQuery || selectedCategory !== "all" || onlyAvailable) && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setOnlyAvailable(false);
                }}
                className="mt-4 px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C]"
              >
                Bütün filtrləri sıfırla
              </button>
            )}
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E9E1F1] divide-y divide-[#E9E1F1]">
            {filteredBooks.map((book, idx) => {
              const isAvailable = book.availableCount > 0;
              return (
                <div
                  key={book.id}
                  onClick={() => setViewingBook(book)}
                  className="p-5 hover:bg-[#F7F4FC]/70 transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-4 items-center group"
                >
                  <div className="md:col-span-6 flex items-start gap-4 min-w-0">
                    <div
                      className={`w-1.5 self-stretch min-h-[54px] flex-shrink-0 ${
                        SPINE_BARS[idx % SPINE_BARS.length]
                      }`}
                    />
                    <div className="min-w-0 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7651B5] block">
                        {book.category}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#21172D] group-hover:text-[#59358C] transition-colors">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[#756B82]">{book.author}</p>
                    </div>
                  </div>

                  <div className="md:col-span-3 text-xs text-[#756B82] space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#21172D]">
                      <MapPin className="w-3.5 h-3.5 text-[#7651B5]" />
                      <span>{book.initialShelf || "Əsas Fond"}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-mono">
                      {book.year && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {book.year}
                        </span>
                      )}
                      {book.isbn && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Hash className="w-3 h-3" /> {book.isbn}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                    {isAvailable ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{book.availableCount} / {book.copiesCount}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Oxucudadır</span>
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewingBook(book);
                      }}
                      className="px-3 py-1.5 text-xs font-bold text-[#59358C] border border-[#D8C9EF] hover:bg-[#F7F4FC]"
                    >
                      Detallar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {viewingBook && (
        <ViewBookModal
          isOpen={Boolean(viewingBook)}
          onClose={() => setViewingBook(null)}
          book={viewingBook}
        />
      )}

      <footer className="py-5 text-center text-xs text-[#756B82] border-t border-[#E9E1F1] bg-[#FFFFFF] mt-12">
        E-KİTABXANA © 2026 • Lənkəran Dövlət Peşə Təhsil Mərkəzi
      </footer>
    </div>
  );
}

export default function ReaderCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4FC] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ReaderCatalogContent />
    </Suspense>
  );
}
