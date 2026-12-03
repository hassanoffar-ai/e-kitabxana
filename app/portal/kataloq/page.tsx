"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Search,
  MapPin,
  Calendar,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  X,
  LogOut,
  Hash,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  getStoredReaderSession,
  verifyReaderSession,
  readerLogout,
  ReaderSession,
} from "@/services/reader-auth-service";
import {
  CatalogBook,
  fetchCatalogBooks,
  filterCatalogBooks,
} from "@/services/catalog-service";

const SPINE_BARS = [
  "bg-[#24123F]",
  "bg-[#38205C]",
  "bg-[#59358C]",
  "bg-[#7651B5]",
];

function ReaderCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [reader, setReader] = useState<ReaderSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [isBooksLoading, setIsBooksLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedBook, setSelectedBook] = useState<CatalogBook | null>(null);

  useEffect(() => {
    let active = true;
    verifyReaderSession()
      .then((verified) => {
        if (!active) return;
        const session = verified || getStoredReaderSession();
        if (!session) {
          router.push("/auth/login");
        } else {
          setReader(session);
        }
      })
      .finally(() => {
        if (active) setIsAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!reader) return;
    fetchCatalogBooks()
      .then((data) => setBooks(data))
      .catch((err) => console.error("Catalog fetch error:", err))
      .finally(() => setIsBooksLoading(false));
  }, [reader]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    books.forEach((b) => {
      if (b.category) set.add(b.category);
    });
    return ["all", ...Array.from(set)];
  }, [books]);

  const filteredBooks = useMemo(() => {
    return filterCatalogBooks(books, searchQuery, selectedCategory, onlyAvailable);
  }, [books, searchQuery, selectedCategory, onlyAvailable]);

  const handleLogout = async () => {
    await readerLogout();
    router.push("/auth/login");
  };

  if (isAuthLoading || !reader) {
    return (
      <div className="min-h-screen bg-[#F7F4FC] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-[#756B82]">E-KİTABXANA yüklənir...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E9E1F1] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/portal"
            className="p-2 text-[#756B82] hover:text-[#24123F] border border-[#E9E1F1] hover:bg-[#F7F4FC] transition-colors"
            title="Şəxsi kabinetə qayıt"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link href="/" className="focus:outline-none">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <span className="hidden md:inline text-xs text-[#756B82] border-l border-[#E9E1F1] pl-3">
            Lənkəran Dövlət Peşə Təhsil Mərkəzi
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-[#21172D]">
              {reader.firstName} {reader.lastName}
            </span>
            <span className="text-[10px] text-[#59358C] font-semibold font-mono">
              Bilet: {reader.ticketNumber}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Çıxış</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Editorial Search Hero */}
        <section className="bg-[#24123F] text-[#FFFFFF] p-6 sm:p-9 border border-[#38205C]">
          <div className="max-w-3xl space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF] block">
              E-KİTABXANA • Elektron Kataloq
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
              Kitabxana Fondunu Axtarın
            </h1>
            <p className="text-xs sm:text-sm text-[#D8C9EF]/85 leading-relaxed">
              Fiziki dərsliklər, peşə ixtisas ədəbiyyatı, rəf ünvanları və mövcud nüsxə sayı üzrə real-vaxt axtarış.
            </p>

            <div className="pt-2 relative">
              <Search className="w-5 h-5 text-[#756B82] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Kitabın adı, müəllif, ISBN və ya kateqoriyaya görə axtarın..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 text-sm bg-[#FFFFFF] text-[#21172D] placeholder:text-[#756B82] border border-[#E9E1F1] focus:outline-none focus:ring-2 focus:ring-[#A88BD7]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#756B82] hover:text-[#24123F]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Category & Availability Filters */}
        <section className="bg-[#FFFFFF] border border-[#E9E1F1] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors ${
                    selectedCategory === cat
                      ? "bg-[#24123F] text-[#FFFFFF] border-[#24123F]"
                      : "bg-[#F7F4FC] text-[#756B82] border-[#E9E1F1] hover:text-[#21172D]"
                  }`}
                >
                  {cat === "all" ? "Bütün Kateqoriyalar" : cat}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#21172D] select-none flex-shrink-0">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#59358C]"
              />
              <span>Yalnız fondda olanlar</span>
            </label>
          </div>

          <div className="text-[11px] text-[#756B82] flex items-center justify-between pt-2 border-t border-[#E9E1F1]">
            <span>
              Tapılan nəşrlər: <strong className="text-[#21172D]">{filteredBooks.length}</strong>
            </span>
            <span>E-KİTABXANA Canlı Kataloqu</span>
          </div>
        </section>

        {/* Editorial Book Presentation */}
        {isBooksLoading ? (
          <div className="py-16 bg-[#FFFFFF] border border-[#E9E1F1] flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-medium text-[#756B82]">Kitabxana fondundan kitablar yüklənir...</p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-16 text-center bg-[#FFFFFF] border border-dashed border-[#D8C9EF] p-8 space-y-2">
            <BookOpen className="w-7 h-7 text-[#7651B5] mx-auto" />
            <h3 className="font-display text-base font-bold text-[#21172D]">
              Axtarışa uyğun kitab tapılmadı
            </h3>
            <p className="text-xs text-[#756B82] max-w-sm mx-auto">
              Zəhmət olmasa axtarış sözünü dəyişin və ya kateqoriya filtrini sıfırlayın.
            </p>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E9E1F1] divide-y divide-[#E9E1F1]">
            {filteredBooks.map((book, idx) => {
              const isAvailable = book.availableCount > 0;
              return (
                <article
                  key={book.id}
                  onClick={() => setSelectedBook(book)}
                  className="group p-5 sm:p-6 hover:bg-[#F7F4FC]/70 transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  {/* Spine + Index + Title */}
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
                      <h3 className="font-display text-lg font-bold text-[#21172D] group-hover:text-[#59358C] transition-colors leading-snug">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[#756B82] font-medium">
                        {book.author}
                        {book.isbn ? ` • ISBN: ${book.isbn}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Shelf & Year */}
                  <div className="md:col-span-3 flex flex-wrap md:flex-col gap-2 md:gap-1 text-xs text-[#756B82]">
                    <div className="flex items-center gap-1.5 text-[#21172D] font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                      <span>{book.shelfLocation || book.initialShelf}</span>
                    </div>
                    {book.year && (
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar className="w-3 h-3 text-[#756B82]" />
                        <span>{book.year}</span>
                      </div>
                    )}
                  </div>

                  {/* Availability & Action */}
                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                    {isAvailable ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Fondda var ({book.availableCount})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Fondda yoxdur</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Book Details Modal */}
        {selectedBook && (
          <div
            className="fixed inset-0 z-50 bg-[#24123F]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedBook(null)}
          >
            <div
              className="bg-[#FFFFFF] max-w-lg w-full border border-[#E9E1F1] shadow-2xl overflow-hidden animate-soft-scale"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-[#24123F] text-[#FFFFFF] px-6 py-5 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D8C9EF]">
                    {selectedBook.category}
                  </span>
                  <h3 className="font-display text-lg font-bold leading-snug mt-1">
                    {selectedBook.title}
                  </h3>
                  <p className="text-xs text-[#D8C9EF] mt-0.5">{selectedBook.author}</p>
                </div>
                <button
                  onClick={() => setSelectedBook(null)}
                  className="p-1 text-[#D8C9EF] hover:text-[#FFFFFF]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {selectedBook.description && (
                  <p className="text-xs text-[#756B82] bg-[#F7F4FC] p-3.5 border border-[#E9E1F1] leading-relaxed">
                    {selectedBook.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F4FC] border border-[#E9E1F1]">
                    <span className="text-[10px] text-[#756B82] uppercase font-bold block">Rəf yeri</span>
                    <span className="font-bold text-[#21172D] flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#7651B5]" />
                      {selectedBook.shelfLocation || selectedBook.initialShelf}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F7F4FC] border border-[#E9E1F1]">
                    <span className="text-[10px] text-[#756B82] uppercase font-bold block">Mövcudluq</span>
                    <span className="font-bold text-[#21172D] mt-1 block">
                      {selectedBook.availableCount > 0
                        ? `Fondda var (${selectedBook.availableCount} nüsxə)`
                        : "Hazırda fondda yoxdur"}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F7F4FC] border border-[#E9E1F1]">
                    <span className="text-[10px] text-[#756B82] uppercase font-bold block">Nəşr ili</span>
                    <span className="font-mono font-bold text-[#21172D] mt-1 block">
                      {selectedBook.year || "—"}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F7F4FC] border border-[#E9E1F1]">
                    <span className="text-[10px] text-[#756B82] uppercase font-bold block">ISBN</span>
                    <span className="font-mono font-bold text-[#21172D] mt-1 flex items-center gap-1">
                      <Hash className="w-3 h-3 text-[#7651B5]" />
                      {selectedBook.isbn || "—"}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 bg-[#F7F4FC] border-l-4 border-[#59358C] text-xs">
                  <p className="font-bold text-[#24123F]">Kitabı necə əldə etmək olar?</p>
                  <p className="text-[#756B82] mt-1">
                    Kitabxanaya yaxınlaşaraq bilet nömrənizi (<strong className="text-[#21172D]">{reader.ticketNumber}</strong>) və rəf yerini (<strong className="text-[#21172D]">{selectedBook.shelfLocation}</strong>) kitabxanaçıya bildirin.
                  </p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setSelectedBook(null)}
                    className="px-5 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] transition-colors"
                  >
                    Bağla
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="py-5 px-6 border-t border-[#E9E1F1] bg-[#FFFFFF] text-center text-xs text-[#756B82]">
        E-KİTABXANA © 2026 • Lənkəran Dövlət Peşə Təhsil Mərkəzi
      </footer>
    </div>
  );
}

export default function ReaderCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4FC] flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-[#756B82]">E-KİTABXANA yüklənir...</p>
          </div>
        </div>
      }
    >
      <ReaderCatalogContent />
    </Suspense>
  );
}
