"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  BookOpen,
  MapPin,
  Layers,
  Laptop,
  BookmarkCheck,
  ShieldCheck,
  Menu,
  X,
  Compass,
  Building2,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  readerLogin,
  getStoredReaderSession,
  verifyReaderSession,
  ReaderSession,
} from "@/services/reader-auth-service";
import { useAuth } from "@/lib/auth-context";
import { apiRequest } from "@/services/api-client";
import { Book } from "@/services/books-service";

const SPINE_TONES = [
  "bg-[#24123F] text-[#FFFFFF]",
  "bg-[#38205C] text-[#FFFFFF]",
  "bg-[#59358C] text-[#FFFFFF]",
  "bg-[#7651B5] text-[#FFFFFF]",
];

function HomePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRegisteredRedirect = searchParams.get("registered") === "1";
  const { user: staffUser, isStaff } = useAuth();

  // Reader session state
  const [readerSession, setReaderSession] = useState<ReaderSession | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Mobile nav drawer
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Live database catalog state (loaded when authenticated)
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchNotice, setSearchNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isRegisteredRedirect) {
      setSuccessMessage(
        "Qeydiyyat tamamlandı! Hesabınız kitabxanaçı təsdiqindən sonra aktivləşəcək."
      );
    }
  }, [isRegisteredRedirect]);

  useEffect(() => {
    let active = true;
    const stored = getStoredReaderSession();
    if (stored) {
      setReaderSession(stored);
      verifyReaderSession()
        .then((verified) => {
          if (active) setReaderSession(verified);
        })
        .finally(() => {
          if (active) setIsCheckingAuth(false);
        });
    } else {
      setIsCheckingAuth(false);
    }
    return () => {
      active = false;
    };
  }, []);

  const hasActiveAccess = Boolean(readerSession) || (Boolean(staffUser) && isStaff);
  const activePortal = readerSession ? "reader" : "admin";

  // Fetch real books from PHP + MySQL API when authenticated
  useEffect(() => {
    if (!hasActiveAccess) {
      setBooks([]);
      return;
    }
    let active = true;
    setIsLoadingBooks(true);
    apiRequest<Book[]>("/books", { portal: activePortal })
      .then((res) => {
        if (active && Array.isArray(res)) {
          setBooks(res);
        }
      })
      .catch(() => {
        if (active) setBooks([]);
      })
      .finally(() => {
        if (active) setIsLoadingBooks(false);
      });
    return () => {
      active = false;
    };
  }, [hasActiveAccess, activePortal]);

  // Real categories computed strictly from database records
  const categoryStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; available: number }>();
    books.forEach((b) => {
      const cat = (b.category || "Digər").trim();
      const prev = map.get(cat) || { name: cat, count: 0, available: 0 };
      prev.count += 1;
      prev.available += b.availableCount > 0 ? 1 : 0;
      map.set(cat, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [books]);

  // Featured / filtered books from actual records
  const displayedBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      const matchCat = selectedCategory === "all" || b.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.isbn && b.isbn.toLowerCase().includes(q))
      );
    });
  }, [books, searchQuery, selectedCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (readerSession) {
      router.push(trimmed ? `/portal/kataloq?q=${encodeURIComponent(trimmed)}` : "/portal/kataloq");
      return;
    }
    if (staffUser && isStaff) {
      router.push(trimmed ? `/kataloq?q=${encodeURIComponent(trimmed)}` : "/kataloq");
      return;
    }
    setSearchNotice(
      "Kataloqda axtarış etmək üçün zəhmət olmasa sağdakı oxucu girişindən hesabınıza daxil olun."
    );
    const loginEl = document.getElementById("oxucu-girisi");
    loginEl?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSearchNotice(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage("Zəhmət olmasa e-poçt ünvanınızı daxil edin.");
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage("Şifrə minimum 6 simvoldan ibarət olmalıdır.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await readerLogin(cleanEmail, password);
      if (!res.success) {
        setErrorMessage(res.error || "E-poçt və ya şifrə yanlışdır.");
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage("Uğurla daxil oldunuz! Şəxsi kabinetə yönləndirilirsiniz...");
      const q = searchQuery.trim();
      setTimeout(() => {
        router.push(q ? `/portal/kataloq?q=${encodeURIComponent(q)}` : "/portal");
      }, 450);
    } catch (err: any) {
      setErrorMessage(err?.message || "Giriş zamanı gözlənilməz xəta baş verdi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col">
      {/* ================= TOP INSTITUTIONAL BAR ================= */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E9E1F1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
          {/* Left: Product Name & Separate Institution Name */}
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/" className="focus:outline-none">
              <BrandLogo variant="dark" size="md" />
            </Link>

            <div className="hidden md:block h-8 w-px bg-[#E9E1F1]" />

            <div className="hidden md:flex flex-col min-w-0">
              <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#756B82]">
                Təhsil Müəssisəsi
              </span>
              <span className="text-xs font-semibold text-[#21172D] truncate">
                Lənkəran Dövlət Peşə Təhsil Mərkəzi
              </span>
            </div>
          </div>

          {/* Center/Right Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-[#756B82]">
            <a href="#kataloq-axtarisi" className="hover:text-[#24123F] editorial-link">
              Fond axtarışı
            </a>
            <a href="#secilmis-nesrler" className="hover:text-[#24123F] editorial-link">
              Kitab fondu
            </a>
            <a href="#bolmeler" className="hover:text-[#24123F] editorial-link">
              Sahələr
            </a>
            <a href="#merkez-haqqinda" className="hover:text-[#24123F] editorial-link">
              Kitabxana haqqında
            </a>
          </nav>

          {/* Actions */}
          <div className="hidden sm:flex items-center gap-2.5">
            {readerSession ? (
              <>
                <Link
                  href="/portal/kataloq"
                  className="px-4 py-2 text-xs font-semibold text-[#59358C] hover:bg-[#F7F4FC] border border-[#E9E1F1] rounded-sm transition-colors"
                >
                  Elektron kataloq
                </Link>
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#24123F] hover:bg-[#38205C] rounded-sm transition-colors"
                >
                  <span>Şəxsi kabinet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            ) : staffUser && isStaff ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#24123F] hover:bg-[#38205C] rounded-sm transition-colors"
              >
                <span>İdarəetmə paneli</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/admin"
                  className="px-3.5 py-2 text-xs font-semibold text-[#756B82] hover:text-[#24123F] transition-colors"
                >
                  İdarəçi girişi
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 text-xs font-bold text-[#59358C] bg-[#FFFFFF] hover:bg-[#F7F4FC] border border-[#D8C9EF] rounded-sm transition-colors"
                >
                  Qeydiyyat
                </Link>
                <a
                  href="#oxucu-girisi"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] rounded-sm transition-colors"
                >
                  <span>Daxil ol</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="sm:hidden p-2 text-[#24123F] border border-[#E9E1F1] rounded-sm bg-[#FFFFFF]"
            aria-label="Menyunu aç"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#E9E1F1] bg-[#FFFFFF] px-4 py-4 space-y-3 animate-fade-up">
            <div className="pb-2 border-b border-[#E9E1F1]">
              <p className="text-[11px] uppercase tracking-wider text-[#756B82] font-semibold">
                Lənkəran Dövlət Peşə Təhsil Mərkəzi
              </p>
            </div>
            <div className="flex flex-col gap-2 text-sm font-semibold text-[#21172D]">
              <a href="#kataloq-axtarisi" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Fond axtarışı
              </a>
              <a href="#secilmis-nesrler" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Kitab fondu
              </a>
              <a href="#bolmeler" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Sahələr
              </a>
              <a href="#merkez-haqqinda" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Kitabxana haqqında
              </a>
            </div>
            <div className="pt-3 border-t border-[#E9E1F1] grid grid-cols-2 gap-2">
              {readerSession ? (
                <Link
                  href="/portal"
                  className="col-span-2 text-center py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#24123F] rounded-sm"
                >
                  Şəxsi kabinetə keç
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="text-center py-2.5 text-xs font-bold text-[#59358C] border border-[#D8C9EF] rounded-sm"
                  >
                    Qeydiyyat
                  </Link>
                  <Link
                    href="/admin"
                    className="text-center py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#24123F] rounded-sm"
                  >
                    İdarəçi girişi
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ================= HERO: EDITORIAL ASYMMETRIC INSTITUTIONAL COMPOSITION ================= */}
      <section className="relative border-b border-[#E9E1F1] bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left 7 Columns: Editorial Welcome, Search Interface & Visual Showcase */}
            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2.5 px-3 py-1 bg-[#F7F4FC] border border-[#E9E1F1] text-[11px] font-bold uppercase tracking-[0.14em] text-[#59358C]">
                  <span className="w-1.5 h-1.5 bg-[#7651B5]" />
                  <span>Lənkəran Dövlət Peşə Təhsil Mərkəzi</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#21172D] leading-[1.15] tracking-tight">
                  Lənkəran Dövlət Peşə Təhsil Mərkəzinin elektron kitabxanasına xoş gəlmisiniz.
                </h1>

                <p className="text-sm sm:text-base text-[#756B82] max-w-2xl leading-relaxed">
                  Tədris proqramlarına uyğun dərsliklər, texniki ixtisas ədəbiyyatı, metodiki vəsaitlər və rəqəmsal sənəd arxivi vahid <strong className="text-[#24123F] font-semibold">E-KİTABXANA</strong> mühitində toplanmışdır.
                </p>
              </div>

              {/* Hero Book Search Interface */}
              <div
                id="kataloq-axtarisi"
                className="bg-[#F7F4FC] border border-[#E9E1F1] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-[0.1em] text-[#59358C] flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Kataloq üzrə sürətli axtarış</span>
                  </span>
                  <Link
                    href={readerSession ? "/portal/kataloq" : staffUser && isStaff ? "/kataloq" : "/auth/login"}
                    className="text-xs font-semibold text-[#7651B5] hover:text-[#24123F] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Tam kataloqa keç</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (searchNotice) setSearchNotice(null);
                      }}
                      placeholder="Kitabın adı, müəllif, ixtisas və ya ISBN..."
                      className="w-full pl-10 pr-4 py-3 text-sm bg-[#FFFFFF] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:ring-2 focus:ring-[#D8C9EF]/60 transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#24123F] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2 transition-colors flex-shrink-0"
                  >
                    <span>Fondda axtar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {searchNotice && (
                  <p className="text-xs text-[#59358C] bg-[#FFFFFF] border border-[#D8C9EF] px-3 py-2">
                    {searchNotice}
                  </p>
                )}
              </div>

              {/* Architectural Campus Visual with Editorial Caption */}
              <div className="relative border border-[#E9E1F1] bg-[#24123F] overflow-hidden group">
                <div className="aspect-[16/9] sm:aspect-[21/10] w-full overflow-hidden">
                  <img
                    src="/ldptm-building.jpg"
                    alt="Lənkəran Dövlət Peşə Təhsil Mərkəzi"
                    className="w-full h-full object-cover object-center opacity-90 group-hover:scale-[1.02] transition-transform duration-700"
                  />
                </div>
                <div className="bg-[#24123F] text-[#FFFFFF] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#59358C]/50">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF] block">
                      Rəsmi Tədris və Kitab Fondu
                    </span>
                    <span className="text-sm font-semibold text-[#FFFFFF]">
                      Lənkəran Dövlət Peşə Təhsil Mərkəzi
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#A88BD7]">
                    E-KİTABXANA Portalı
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Reader Portal Access / Login Panel */}
            <div id="oxucu-girisi" className="lg:col-span-5">
              <div className="bg-[#FFFFFF] border border-[#E9E1F1] shadow-[0_20px_50px_-24px_rgba(36,18,63,0.18)]">
                {/* Dark Purple Editorial Header Strip */}
                <div className="bg-[#24123F] text-[#FFFFFF] px-6 sm:px-8 py-6 border-b border-[#38205C]">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF]">
                      E-KİTABXANA
                    </span>
                    <span className="text-[11px] text-[#A88BD7] font-medium">
                      Oxucu Kabineti
                    </span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FFFFFF]">
                    {readerSession ? "Aktiv oxucu sessiyası" : "Oxucu girişi"}
                  </h2>
                  <p className="text-xs text-[#D8C9EF] mt-1">
                    {readerSession
                      ? "Kitabxana fonduna və rəqəmsal resurslara tam çıxışınız aktivdir."
                      : "Tələbə və müəllim heyəti üçün elektron kataloq və rəqəmsal kitabxana girişi."}
                  </p>
                </div>

                {/* Body */}
                <div className="p-6 sm:p-8">
                  {isCheckingAuth ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-3 text-[#756B82]">
                      <Loader2 className="w-6 h-6 animate-spin text-[#7651B5]" />
                      <span className="text-xs font-medium">Sessiya yoxlanılır...</span>
                    </div>
                  ) : readerSession ? (
                    <div className="space-y-5">
                      <div className="p-4 bg-[#F7F4FC] border border-[#E9E1F1] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#21172D]">
                            {readerSession.firstName} {readerSession.lastName}
                          </span>
                          <span className="px-2 py-0.5 bg-[#D8C9EF]/50 text-[#24123F] text-[10px] font-mono font-bold">
                            {readerSession.ticketNumber}
                          </span>
                        </div>
                        <p className="text-xs text-[#756B82]">{readerSession.email}</p>
                        <p className="text-[11px] font-semibold text-[#59358C]">
                          {readerSession.category} • {readerSession.department}
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <Link
                          href="/portal"
                          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-sm font-bold transition-colors"
                        >
                          <span>Şəxsi kabinetə keç</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                          href="/portal/kataloq"
                          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#FFFFFF] hover:bg-[#F7F4FC] text-[#24123F] border border-[#E9E1F1] text-xs font-bold transition-colors"
                        >
                          <BookOpen className="w-4 h-4 text-[#7651B5]" />
                          <span>Elektron kataloqda axtar</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <>
                      {errorMessage && (
                        <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      {successMessage && (
                        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>{successMessage}</span>
                        </div>
                      )}

                      <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div>
                          <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                            E-poçt ünvanı
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="email"
                              required
                              autoComplete="email"
                              placeholder="ad.soyad@ldptm.edu.az"
                              value={email}
                              onChange={(e) => {
                                setEmail(e.target.value);
                                if (errorMessage) setErrorMessage(null);
                              }}
                              className="w-full pl-10 pr-3.5 py-3 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#7651B5] focus:ring-2 focus:ring-[#D8C9EF]/60 transition-all"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em]">
                              Şifrə
                            </label>
                            <span className="text-[11px] text-[#756B82]">Min. 6 simvol</span>
                          </div>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type={showPassword ? "text" : "password"}
                              required
                              autoComplete="current-password"
                              placeholder="••••••••"
                              value={password}
                              onChange={(e) => {
                                setPassword(e.target.value);
                                if (errorMessage) setErrorMessage(null);
                              }}
                              className="w-full pl-10 pr-10 py-3 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#7651B5] focus:ring-2 focus:ring-[#D8C9EF]/60 transition-all"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#756B82] hover:text-[#24123F]"
                              aria-label={showPassword ? "Şifrəni gizlə" : "Şifrəni göstər"}
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#59358C] hover:bg-[#38205C] active:bg-[#24123F] text-[#FFFFFF] text-sm font-bold transition-colors disabled:opacity-60"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Daxil olunur...</span>
                            </>
                          ) : (
                            <>
                              <span>Daxil ol</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </form>

                      <div className="mt-6 pt-5 border-t border-[#E9E1F1] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#756B82]">Hesabınız yoxdur?</span>
                        <Link
                          href="/register"
                          className="font-bold text-[#59358C] hover:text-[#24123F] inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Qeydiyyatdan keçin</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </>
                  )}

                  {/* Quick portal links */}
                  <div className="mt-5 pt-4 border-t border-[#E9E1F1] flex items-center justify-between text-[11px] text-[#756B82]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#7651B5]" />
                      <span>Kitabxana heyəti üçün:</span>
                    </span>
                    <Link
                      href="/admin"
                      className="font-bold text-[#24123F] hover:text-[#7651B5] underline underline-offset-4"
                    >
                      İdarəetmə paneli
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURED BOOKS & LIVE CATEGORIES (REAL DATA) ================= */}
      <section id="secilmis-nesrler" className="py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E9E1F1]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1.5">
                E-KİTABXANA FONDU
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#21172D]">
                Kataloqdan seçilmiş nəşrlər və bölmələr
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#756B82] max-w-md">
              Göstərilən bütün kitablar və sahə bölgüsü birbaşa mərkəzin real kitabxana bazasından əldə edilir.
            </p>
          </div>

          {!hasActiveAccess ? (
            /* Dignified Unauthenticated Access Notice (No Fake Data) */
            <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#59358C]">
                  Oxucu girişi tələb olunur
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#21172D]">
                  Canlı kitab fondu, rəf ünvanları və elektron vəsaitlər oxucu kabinetində açılır
                </h3>
                <p className="text-sm text-[#756B82] leading-relaxed max-w-2xl">
                  Təhlükəsizlik və real nüsxə uçotu qaydalarına uyğun olaraq kataloq qeydləri yalnız qeydiyyatlı tələbə, müəllim və kitabxana heyəti üçün təqdim olunur.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <a
                  href="#oxucu-girisi"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs font-bold transition-colors"
                >
                  <span>Oxucu girişinə keç</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#F7F4FC] hover:bg-[#D8C9EF]/40 text-[#24123F] border border-[#E9E1F1] text-xs font-bold transition-colors"
                >
                  <span>Yeni oxucu qeydiyyatı</span>
                </Link>
              </div>
            </div>
          ) : isLoadingBooks ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-44 bg-[#FFFFFF] border border-[#E9E1F1] p-6 animate-pulse space-y-3"
                >
                  <div className="h-3 w-24 bg-[#E9E1F1]" />
                  <div className="h-5 w-3/4 bg-[#E9E1F1]" />
                  <div className="h-3 w-1/2 bg-[#F7F4FC]" />
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            /* Empty Database State (No Fake Books) */
            <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center space-y-3">
              <div className="w-12 h-12 mx-auto bg-[#F7F4FC] border border-[#E9E1F1] flex items-center justify-center text-[#59358C]">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#21172D]">
                Hazırda fondda qeydiyyatlı nəşr yoxdur
              </h3>
              <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto">
                Kitabxanaçılar tərəfindən kitablar əlavə edildikdə seçilmiş nəşrlər və kateqoriyalar avtomatik burada göstəriləcək.
              </p>
            </div>
          ) : (
            <div className="space-y-12">
              {/* Categories Strip based on actual database records */}
              <div id="bolmeler" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#756B82]">
                    Mövzu və ixtisas sahələri ({categoryStats.length})
                  </h3>
                  {selectedCategory !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className="text-xs font-semibold text-[#59358C] hover:underline"
                    >
                      Bütün sahələri göstər
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className={`px-4 py-2 text-xs font-bold border transition-colors ${
                      selectedCategory === "all"
                        ? "bg-[#24123F] text-[#FFFFFF] border-[#24123F]"
                        : "bg-[#FFFFFF] text-[#21172D] border-[#E9E1F1] hover:border-[#A88BD7]"
                    }`}
                  >
                    Hamısı ({books.length})
                  </button>
                  {categoryStats.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`px-4 py-2 text-xs font-semibold border transition-colors ${
                        selectedCategory === cat.name
                          ? "bg-[#59358C] text-[#FFFFFF] border-[#59358C]"
                          : "bg-[#FFFFFF] text-[#21172D] border-[#E9E1F1] hover:border-[#A88BD7]"
                      }`}
                    >
                      {cat.name}{" "}
                      <span className="opacity-70 font-mono ml-1">({cat.count})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Editorial Asymmetric Presentation of Actual Books */}
              {displayedBooks.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-8 text-center">
                  <p className="text-sm font-semibold text-[#21172D]">
                    Seçilmiş filtrə uyğun kitab tapılmadı.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Lead Spotlight Monograph */}
                  {displayedBooks[0] && (
                    <div className="lg:col-span-5 bg-[#24123F] text-[#FFFFFF] p-7 sm:p-8 flex flex-col justify-between border border-[#38205C]">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF]">
                            {displayedBooks[0].category}
                          </span>
                          <span className="text-[11px] font-mono text-[#A88BD7]">
                            {displayedBooks[0].availableCount > 0
                              ? `${displayedBooks[0].availableCount} nüsxə mövcuddur`
                              : "Oxucudadır"}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-bold leading-snug text-[#FFFFFF]">
                          {displayedBooks[0].title}
                        </h3>
                        <p className="text-sm text-[#D8C9EF] font-medium">
                          {displayedBooks[0].author}
                        </p>
                        {displayedBooks[0].description && (
                          <p className="text-xs text-[#D8C9EF]/80 leading-relaxed line-clamp-3">
                            {displayedBooks[0].description}
                          </p>
                        )}
                      </div>

                      <div className="mt-8 pt-4 border-t border-[#38205C] flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-[#D8C9EF]">
                          <MapPin className="w-3.5 h-3.5 text-[#A88BD7]" />
                          <span>{displayedBooks[0].initialShelf}</span>
                        </span>
                        <Link
                          href={readerSession ? "/portal/kataloq" : "/kataloq"}
                          className="font-bold text-[#FFFFFF] hover:text-[#D8C9EF] inline-flex items-center gap-1"
                        >
                          <span>Kataloqda bax</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Editorial Ledger Rows for Next Books */}
                  <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E9E1F1] divide-y divide-[#E9E1F1]">
                    {displayedBooks.slice(1, 6).map((book, idx) => (
                      <div
                        key={book.id}
                        className="p-5 flex items-start justify-between gap-4 hover:bg-[#F7F4FC]/70 transition-colors"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <div
                            className={`w-10 h-14 flex-shrink-0 flex flex-col items-center justify-center font-mono text-[10px] font-bold ${
                              SPINE_TONES[idx % SPINE_TONES.length]
                            }`}
                          >
                            <span>0{idx + 2}</span>
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7651B5] block">
                              {book.category}
                            </span>
                            <h4 className="font-display text-base font-bold text-[#21172D] truncate">
                              {book.title}
                            </h4>
                            <p className="text-xs text-[#756B82]">
                              {book.author}
                              {book.year ? ` • ${book.year}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0 space-y-1">
                          <span
                            className={`inline-block px-2.5 py-0.5 text-[10px] font-bold ${
                              book.availableCount > 0
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {book.availableCount > 0
                              ? `${book.availableCount} hazır`
                              : "Mövcud deyil"}
                          </span>
                          <div className="text-[11px] text-[#756B82] flex items-center justify-end gap-1">
                            <MapPin className="w-3 h-3 text-[#7651B5]" />
                            <span>{book.initialShelf}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ================= INSTITUTIONAL LIBRARY INFORMATION ================= */}
      <section
        id="merkez-haqqinda"
        className="bg-[#24123F] text-[#FFFFFF] border-t border-[#38205C] py-14 sm:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D8C9EF]">
                Lənkəran Dövlət Peşə Təhsil Mərkəzi
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                Peşə təhsili üçün vahid bilik və rəqəmsal mənbə mərkəzi
              </h2>
              <p className="text-sm text-[#D8C9EF]/85 leading-relaxed">
                E-KİTABXANA tələbələrin, müəllimlərin və mütəxəssislərin peşə hazırlığı üzrə tədris vəsaitlərinə sürətli, nizamlı və şəffaf çıxışını təmin edir.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#38205C] border border-[#38205C]">
              <div className="bg-[#24123F] p-6 space-y-2.5">
                <BookOpen className="w-5 h-5 text-[#A88BD7]" />
                <h3 className="text-sm font-bold text-[#FFFFFF]">
                  Fiziki fond və rəf naviqasiyası
                </h3>
                <p className="text-xs text-[#D8C9EF]/80 leading-relaxed">
                  Hər bir kitabın unikal inventar nömrəsi, fiziki vəziyyəti və dəqiq zal/rəf ünvanı real vaxtda izlənilir.
                </p>
              </div>

              <div className="bg-[#24123F] p-6 space-y-2.5">
                <Laptop className="w-5 h-5 text-[#A88BD7]" />
                <h3 className="text-sm font-bold text-[#FFFFFF]">
                  Rəqəmsal kitabxana arxivi
                </h3>
                <p className="text-xs text-[#D8C9EF]/80 leading-relaxed">
                  PDF, EPUB və tədris materiallarını birbaşa brauzerdə oxumaq və ya cihazınıza yükləmək mümkündür.
                </p>
              </div>

              <div className="bg-[#24123F] p-6 space-y-2.5">
                <BookmarkCheck className="w-5 h-5 text-[#A88BD7]" />
                <h3 className="text-sm font-bold text-[#FFFFFF]">
                  Oxucu bileti və rezervasiya
                </h3>
                <p className="text-xs text-[#D8C9EF]/80 leading-relaxed">
                  Təsdiqlənmiş oxucular aktiv kitab istiqrazlarını, qaytarılma tarixlərini və növbə statusunu izləyir.
                </p>
              </div>

              <div className="bg-[#24123F] p-6 space-y-2.5">
                <Building2 className="w-5 h-5 text-[#A88BD7]" />
                <h3 className="text-sm font-bold text-[#FFFFFF]">
                  İnstitusional uçot və hesabat
                </h3>
                <p className="text-xs text-[#D8C9EF]/80 leading-relaxed">
                  Kitabxana əməkdaşları üçün inventar auditi, dövriyyə jurnalı və rəsmi hesabat sənədləri təqdim olunur.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ELEGANT FOOTER ================= */}
      <footer className="bg-[#FFFFFF] border-t border-[#E9E1F1] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
            <BrandLogo variant="dark" size="sm" />
            <span className="hidden sm:inline text-[#E9E1F1]">|</span>
            <span className="text-xs font-medium text-[#756B82]">
              Lənkəran Dövlət Peşə Təhsil Mərkəzi
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#756B82]">
            <Link href="/register" className="hover:text-[#24123F] transition-colors">
              Oxucu qeydiyyatı
            </Link>
            <Link href="/portal/kataloq" className="hover:text-[#24123F] transition-colors">
              Elektron kataloq
            </Link>
            <Link href="/admin" className="hover:text-[#24123F] transition-colors">
              İdarəetmə paneli
            </Link>
            <span className="text-[#756B82]/80 font-normal">
              E-KİTABXANA © 2026
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F4FC] flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#7651B5] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold tracking-wider uppercase text-[#756B82]">
              E-KİTABXANA yüklənir...
            </p>
          </div>
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
