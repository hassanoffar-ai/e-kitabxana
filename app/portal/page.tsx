"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Clock,
  Search,
  LogOut,
  AlertTriangle,
  GraduationCap,
  Briefcase,
  ArrowRight,
  Bookmark,
  Laptop,
  CheckCircle2,
  AlertCircle,
  MapPin,
  X,
  Download,
  FileText,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  getStoredReaderSession,
  verifyReaderSession,
  readerLogout,
  ReaderSession,
} from "@/services/reader-auth-service";
import {
  getMyReaderLoans,
  Loan,
  getMyReaderReservations,
  Reservation,
  Reader,
  isReaderPending,
  isReaderBlocked,
} from "@/services/circulation-service";
import {
  CatalogBook,
  fetchCatalogBooks,
  filterCatalogBooks,
} from "@/services/catalog-service";
import {
  DigitalResource,
  getDigitalResources,
  downloadDigitalResource,
} from "@/services/digital-library-service";
import { DocumentPreviewModal } from "@/components/digital/document-preview-modal";
import { AiAssistantWidget } from "@/components/assistant/ai-assistant-widget";

function ReaderPortalContent() {
  const router = useRouter();

  const [reader, setReader] = useState<ReaderSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [loans, setLoans] = useState<Loan[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [readerRecord] = useState<Reader | null>(null);

  const [catalogBooks, setCatalogBooks] = useState<CatalogBook[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [digitalResources, setDigitalResources] = useState<DigitalResource[]>([]);
  const [isDigitalLoading, setIsDigitalLoading] = useState(true);
  const [previewResource, setPreviewResource] = useState<DigitalResource | null>(null);

  const fetchDigital = () => {
    setIsDigitalLoading(true);
    getDigitalResources("reader")
      .then((data) => setDigitalResources(data))
      .catch((err) => console.error("Digital resources fetch error:", err))
      .finally(() => setIsDigitalLoading(false));
  };

  useEffect(() => {
    if (!reader) return;
    fetchDigital();
    const handleUpdate = () => fetchDigital();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, [reader]);

  const handleDownloadDigital = async (res: DigitalResource) => {
    await downloadDigitalResource(res, "reader");
    fetchDigital();
  };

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
    if (reader?.id) {
      Promise.all([
        getMyReaderLoans().catch(() => []),
        getMyReaderReservations().catch(() => []),
      ]).then(([myLoans, myReservations]) => {
        setLoans(myLoans);
        setReservations(myReservations);
      });
    }
  }, [reader]);

  useEffect(() => {
    if (!reader) return;
    fetchCatalogBooks()
      .then((data) => setCatalogBooks(data))
      .catch((err) => console.error("Catalog fetch error:", err))
      .finally(() => setIsCatalogLoading(false));
  }, [reader]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    catalogBooks.forEach((b) => {
      if (b.category) set.add(b.category);
    });
    return ["all", ...Array.from(set)];
  }, [catalogBooks]);

  const filteredCatalog = useMemo(() => {
    return filterCatalogBooks(catalogBooks, catalogQuery, selectedCategory, onlyAvailable);
  }, [catalogBooks, catalogQuery, selectedCategory, onlyAvailable]);

  const handleLogout = async () => {
    await readerLogout();
    router.push("/auth/login");
  };

  if (isAuthLoading || !reader) {
    return (
      <div className="min-h-screen bg-[#F7F4FC] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold uppercase tracking-wider text-[#756B82]">
            E-KİTABXANA yüklənir...
          </p>
        </div>
      </div>
    );
  }

  const currentStatus = readerRecord?.status || reader.status || "pending";
  const isPending = isReaderPending(currentStatus);
  const isBlocked = isReaderBlocked(currentStatus);
  const ticketNumber = readerRecord?.ticketNumber || reader.ticketNumber || "OX-1045";
  const department =
    readerRecord?.department ||
    reader.department ||
    (reader.category === "Müəllim" ? "Kafedra" : "Tələbə qrupu");

  const activeLoans = loans.filter((l) => l.status === "Aktiv" || l.status === "Gecikib");
  const readerCategory = reader.category === "Müəllim" ? "Müəllim" : "Tələbə";
  const fullName = `${reader.firstName} ${reader.lastName}`.trim() || "Oxucu";

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E9E1F1] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" className="focus:outline-none">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <div className="hidden md:block h-6 w-px bg-[#E9E1F1]" />
          <span className="hidden md:inline text-xs font-medium text-[#756B82] truncate">
            Lənkəran Dövlət Peşə Təhsil Mərkəzi
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-[#756B82]">
          <Link href="/portal/kataloq" className="hover:text-[#24123F] transition-colors">
            Elektron kataloq
          </Link>
          <a href="#elektron-kitabxana" className="hover:text-[#24123F] transition-colors">
            Rəqəmsal resurslar
          </a>
          <a href="#borc-kitablar" className="hover:text-[#24123F] transition-colors">
            Məndə olan kitablar
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-[#21172D]">{fullName}</span>
            <span className="text-[10px] text-[#59358C] font-semibold font-mono">
              Bilet: {ticketNumber}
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

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Pending Approval Banner */}
        {isPending && (
          <div className="p-4 sm:p-5 bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm flex items-start gap-3.5">
            <div className="w-9 h-9 bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-800 flex-shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-bold text-sm">Hesabınız ilkin təsdiq gözləyir</span>
                <span className="px-2 py-0.5 bg-amber-200 text-amber-950 text-[10px] font-bold">
                  Təsdiq gözləyir
                </span>
              </div>
              <p className="text-amber-900 leading-relaxed">
                Hesabınız ilkin təsdiq gözləyir. Fiziki kitab götürmək üçün kitabxanaya yaxınlaşın.
              </p>
            </div>
          </div>
        )}

        {/* Editorial Reader Dossier Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#E9E1F1] bg-[#FFFFFF]">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#24123F] text-[#FFFFFF] flex items-center justify-center font-display font-bold text-2xl flex-shrink-0 border border-[#59358C]">
                {reader.firstName?.[0] || "O"}
                {reader.lastName?.[0] || "X"}
              </div>
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                    {readerCategory === "Müəllim" ? (
                      <Briefcase className="w-3.5 h-3.5" />
                    ) : (
                      <GraduationCap className="w-3.5 h-3.5" />
                    )}
                    <span>{readerCategory}</span>
                  </span>

                  {isPending ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      <Clock className="w-3 h-3" />
                      <span>Təsdiq gözləyir</span>
                    </span>
                  ) : isBlocked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      <AlertCircle className="w-3 h-3" />
                      <span>Bloklanıb</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Aktiv</span>
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#21172D] leading-tight">
                  Xoş gəlmisiniz, {fullName}
                </h1>
                <p className="text-xs text-[#756B82]">
                  Lənkəran Dövlət Peşə Təhsil Mərkəzi • Oxucu Şəxsi Kabineti
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E9E1F1] text-xs">
              <div>
                <span className="text-[#756B82] block text-[11px]">Oxucu Bileti</span>
                <span className="font-bold text-[#59358C] text-sm font-mono">{ticketNumber}</span>
              </div>
              <div>
                <span className="text-[#756B82] block text-[11px]">Qrup / Şöbə</span>
                <span className="font-semibold text-[#21172D] truncate block" title={department}>
                  {department || "—"}
                </span>
              </div>
              <div>
                <span className="text-[#756B82] block text-[11px]">Telefon</span>
                <span className="font-semibold text-[#21172D] truncate block">
                  {reader.phone || readerRecord?.phone || "—"}
                </span>
              </div>
              <div>
                <span className="text-[#756B82] block text-[11px]">E-poçt</span>
                <span className="font-medium text-[#21172D] truncate block" title={reader.email}>
                  {reader.email || "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#24123F] text-[#FFFFFF] p-6 sm:p-8 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#38205C]">
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF]">
                Sürətli Keçid
              </span>
              <h2 className="font-display text-lg font-bold">
                E-KİTABXANA Kataloqu
              </h2>
              <p className="text-xs text-[#D8C9EF]/80 leading-relaxed">
                Fonddakı bütün dərslikləri axtarın, rəf ünvanını dəqiqləşdirin və mövcud nüsxə sayına baxın.
              </p>
            </div>
            <div className="mt-6 space-y-2.5">
              <Link
                href="/portal/kataloq"
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#7651B5] hover:bg-[#59358C] text-[#FFFFFF] text-xs font-bold transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Kitab Fondunu Axtar</span>
              </Link>
              <a
                href="#elektron-kitabxana"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-[#59358C] hover:bg-[#38205C] text-[#D8C9EF] text-xs font-semibold transition-colors"
              >
                <Laptop className="w-4 h-4" />
                <span>Rəqəmsal resurslar ({digitalResources.length})</span>
              </a>
            </div>
          </div>
        </section>

        {/* Real-time Catalog Quick Search */}
        <section id="fond-axtarisi" className="bg-[#FFFFFF] border border-[#E9E1F1] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E9E1F1]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#21172D]">
                Kitab Fondunun Real-Vaxt Axtarışı
              </h2>
              <p className="text-xs text-[#756B82] mt-0.5">
                Kitabxana bazasından birbaşa mövcudluq statusu və rəf məlumatları
              </p>
            </div>

            <Link
              href="/portal/kataloq"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#59358C] hover:bg-[#F7F4FC] border border-[#D8C9EF] transition-colors self-start sm:self-auto"
            >
              <span>Geniş Kataloq</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Kitabın adı, müəllif və ya kateqoriya ilə axtarın..."
                value={catalogQuery}
                onChange={(e) => setCatalogQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-3 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder:text-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all font-medium"
              />
              {catalogQuery && (
                <button
                  onClick={() => setCatalogQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#756B82] hover:text-[#24123F]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap border transition-all ${
                      selectedCategory === cat
                        ? "bg-[#24123F] text-[#FFFFFF] border-[#24123F]"
                        : "bg-[#F7F4FC] text-[#756B82] border-[#E9E1F1] hover:text-[#21172D]"
                    }`}
                  >
                    {cat === "all" ? "Bütün sahələr" : cat}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#21172D] select-none flex-shrink-0">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#59358C] border-[#D8C9EF]"
                />
                <span>Yalnız fondda olanlar</span>
              </label>
            </div>
          </div>

          {isCatalogLoading ? (
            <div className="py-10 text-center text-xs text-[#756B82]">Kitablar yüklənir...</div>
          ) : filteredCatalog.length === 0 ? (
            <div className="py-10 text-center bg-[#F7F4FC] border border-dashed border-[#D8C9EF] p-6">
              <p className="text-xs text-[#756B82] font-semibold">Axtarışa uyğun kitab tapılmadı</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E9E1F1] border border-[#E9E1F1]">
              {filteredCatalog.slice(0, 6).map((book) => {
                const isAvailable = book.availableCount > 0;
                return (
                  <div
                    key={book.id}
                    className="p-4 sm:p-5 bg-[#FFFFFF] hover:bg-[#F7F4FC]/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                          {book.category}
                        </span>
                        <span className="text-[11px] font-mono text-[#756B82]">{book.year}</span>
                      </div>
                      <h4 className="font-display text-base font-bold text-[#21172D] truncate">
                        {book.title}
                      </h4>
                      <p className="text-xs text-[#756B82]">{book.author}</p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0">
                      {isAvailable ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Fondda var ({book.availableCount})</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertCircle className="w-3 h-3" />
                          <span>Hazırda fondda yoxdur</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs font-medium text-[#21172D]">
                        <MapPin className="w-3 h-3 text-[#7651B5]" />
                        <span>{book.shelfLocation || book.initialShelf}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredCatalog.length > 6 && (
            <div className="text-center pt-2">
              <Link
                href="/portal/kataloq"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#59358C] hover:text-[#24123F]"
              >
                <span>Bütün fonda bax ({filteredCatalog.length} kitab)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* Real-time Digital Resources Section */}
        <section id="elektron-kitabxana" className="bg-[#FFFFFF] border border-[#E9E1F1] p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E9E1F1]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#21172D]">
                Rəqəmsal Resurslar və Tədris Materialları
              </h2>
              <p className="text-xs text-[#756B82] mt-0.5">
                Mərkəzin tədris fondundakı elektron dərsliklər, PDF və metodiki vəsaitlər
              </p>
            </div>
            <span className="px-3 py-1 text-xs font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF] self-start sm:self-auto">
              {digitalResources.length} elektron vəsait
            </span>
          </div>

          {isDigitalLoading ? (
            <div className="py-10 text-center text-xs text-[#756B82]">Elektron resurslar yüklənir...</div>
          ) : digitalResources.length === 0 ? (
            <div className="py-10 text-center bg-[#F7F4FC] border border-dashed border-[#D8C9EF] p-6">
              <Laptop className="w-6 h-6 text-[#7651B5] mx-auto mb-2" />
              <h4 className="text-sm font-bold text-[#21172D]">
                Hazırda rəqəmsal vəsait əlavə edilməyib
              </h4>
              <p className="text-xs text-[#756B82] max-w-sm mx-auto mt-1">
                Kitabxanaçı tərəfindən elektron dərsliklər yükləndikdə burada dərhal görünəcək.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {digitalResources.map((res) => (
                <div
                  key={res.id}
                  className="p-5 border border-[#E9E1F1] bg-[#F7F4FC]/50 hover:bg-[#FFFFFF] hover:border-[#A88BD7] transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold font-mono bg-[#24123F] text-[#FFFFFF]">
                        {res.format} • {res.fileSize}
                      </span>
                      <span className="text-[10px] text-[#756B82] font-mono">
                        {res.downloadCount ?? res.downloadsCount ?? 0} yükləmə
                      </span>
                    </div>

                    <div>
                      <h4 className="font-display text-sm font-bold text-[#21172D] line-clamp-2 leading-snug">
                        {res.title}
                      </h4>
                      <p className="text-xs text-[#756B82] font-medium truncate mt-0.5">
                        {res.author}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-[#FFFFFF] border border-[#E9E1F1] text-[#59358C]">
                        {res.category}
                      </span>
                    </div>

                    {res.description && (
                      <p className="text-xs text-[#756B82] line-clamp-2 leading-relaxed">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E9E1F1] flex items-center justify-between gap-2">
                    <button
                      onClick={() => setPreviewResource(res)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D8C9EF] bg-[#FFFFFF] hover:bg-[#F7F4FC] text-[#24123F] font-semibold text-xs transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#7651B5]" />
                      <span>Oxu / Baxış</span>
                    </button>

                    <button
                      onClick={() => handleDownloadDigital(res)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] font-bold text-xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Yüklə</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Borrowed Books & Reservations */}
        <div id="borc-kitablar" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Borrowed Books */}
          <section className="bg-[#FFFFFF] border border-[#E9E1F1] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E1F1]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#21172D]">Məndə Olan Kitablar</h2>
                <p className="text-xs text-[#756B82]">Təhvil verilməli olan aktiv nüsxələr</p>
              </div>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                {activeLoans.length} kitab
              </span>
            </div>

            {activeLoans.length === 0 ? (
              <div className="text-center py-8 px-4 bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
                <BookOpen className="w-6 h-6 text-[#7651B5] mx-auto mb-2" />
                <h4 className="text-xs font-bold text-[#21172D]">Hazırda borcda kitabınız yoxdur</h4>
                <p className="text-[11px] text-[#756B82] mt-1">
                  Bilet nömrəniz ({ticketNumber}) ilə kitabxanadan kitab götürə bilərsiniz.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E9E1F1] border border-[#E9E1F1]">
                {activeLoans.map((loan) => (
                  <div key={loan.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#21172D] truncate">{loan.bookTitle}</h4>
                      <p className="text-xs text-[#756B82]">{loan.bookAuthor}</p>
                      <span className="inline-block mt-1 font-mono text-[10px] font-bold text-[#59358C] bg-[#F7F4FC] px-2 py-0.5 border border-[#D8C9EF]">
                        {loan.inventoryNumber}
                      </span>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="text-[10px] text-[#756B82] block">Təhvil tarixi</span>
                      <span className="font-mono text-xs font-bold text-[#21172D] block">{loan.dueDate}</span>
                      {loan.status === "Gecikib" && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Gecikib
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Reservations */}
          <section className="bg-[#FFFFFF] border border-[#E9E1F1] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E1F1]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#21172D] flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#7651B5]" />
                  <span>Rezervasiya Tarixçəsi</span>
                </h2>
                <p className="text-xs text-[#756B82]">Növbəyə durduğunuz kitab sifarişləri</p>
              </div>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]">
                {reservations.length} qeyd
              </span>
            </div>

            {reservations.length === 0 ? (
              <div className="text-center py-8 px-4 bg-[#F7F4FC] border border-dashed border-[#D8C9EF]">
                <Bookmark className="w-6 h-6 text-[#7651B5] mx-auto mb-2" />
                <h4 className="text-xs font-bold text-[#21172D]">Aktiv rezervasiya tapılmadı</h4>
                <p className="text-[11px] text-[#756B82] mt-1">
                  Fondda olmayan nəşrlər üzrə növbə qeydiyyatı burada görünür.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E9E1F1] border border-[#E9E1F1]">
                {reservations.map((res) => (
                  <div key={res.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-[#21172D] truncate">{res.bookTitle}</h4>
                      <p className="text-xs text-[#756B82]">{res.bookAuthor}</p>
                      <span className="text-[11px] text-[#756B82] font-mono">{res.reservedDate}</span>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-[11px] font-bold flex-shrink-0 ${
                        res.status === "Nüsxə ayrıldı"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : res.status === "Ləğv edildi"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-[#F7F4FC] text-[#59358C] border border-[#D8C9EF]"
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <footer className="mt-10 py-6 border-t border-[#E9E1F1] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#756B82]">
          <span className="font-semibold text-[#24123F]">E-KİTABXANA © 2026</span>
          <span>Lənkəran Dövlət Peşə Təhsil Mərkəzi</span>
        </footer>

        {previewResource && (
          <DocumentPreviewModal
            isOpen={Boolean(previewResource)}
            resource={previewResource}
            portal="reader"
            onClose={() => setPreviewResource(null)}
          />
        )}
      </main>

      <AiAssistantWidget portal="reader" />
    </div>
  );
}

export default function ReaderPortalPage() {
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
      <ReaderPortalContent />
    </Suspense>
  );
}
