"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import {
  readerLogin,
  getStoredReaderSession,
  verifyReaderSession,
} from "@/services/reader-auth-service";

function ReaderLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRegisteredRedirect = searchParams.get("registered") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isRegisteredRedirect) {
      setSuccessMessage(
        "Qeydiyyat tamamlandı! Hesabınız kitabxanaçı təsdiqindən sonra aktivləşəcək."
      );
    }
  }, [isRegisteredRedirect]);

  useEffect(() => {
    const existingSession = getStoredReaderSession();
    if (existingSession) {
      verifyReaderSession().then((verified) => {
        if (verified) {
          router.push("/portal");
        }
      });
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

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

      setSuccessMessage("Uğurla daxil oldunuz! Oxucu portalına yönləndirilirsiniz...");
      setTimeout(() => {
        router.push("/portal");
      }, 450);
    } catch (err: any) {
      setErrorMessage(err?.message || "Giriş zamanı gözlənilməz xəta baş verdi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col lg:flex-row">
      {/* Left Deep Purple Architectural Panel */}
      <div className="lg:w-5/12 bg-[#24123F] text-[#FFFFFF] p-8 sm:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#38205C]">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="focus:outline-none">
              <BrandLogo variant="light" size="md" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D8C9EF] hover:text-[#FFFFFF] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Əsas səhifə</span>
            </Link>
          </div>

          <div className="space-y-4 pt-4 lg:pt-12">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A88BD7]">
              Lənkəran Dövlət Peşə Təhsil Mərkəzi
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#FFFFFF]">
              Lənkəran Dövlət Peşə Təhsil Mərkəzinin elektron kitabxanasına xoş gəlmisiniz.
            </h1>
            <p className="text-sm text-[#D8C9EF]/85 leading-relaxed max-w-md">
              Şəxsi oxucu kabinetinizə daxil olaraq kitab fondunda axtarış edin, rəf yerlərini yoxlayın və rəqəmsal resurslardan istifadə edin.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#38205C] flex items-center justify-between text-xs text-[#A88BD7]">
          <span>E-KİTABXANA © 2026</span>
          <Link href="/admin" className="text-[#D8C9EF] hover:text-[#FFFFFF] font-semibold">
            İdarəçi girişi
          </Link>
        </div>
      </div>

      {/* Right Clean White Login Surface */}
      <div className="lg:w-7/12 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E9E1F1] p-7 sm:p-10 shadow-[0_20px_50px_-24px_rgba(36,18,63,0.16)]">
          <div className="mb-6 pb-5 border-b border-[#E9E1F1]">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7651B5] block mb-1">
              Oxucu Kabineti
            </span>
            <h2 className="font-display text-2xl font-bold text-[#21172D]">
              Hesaba daxil olun
            </h2>
          </div>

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

          <form onSubmit={handleSubmit} className="space-y-4">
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
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-sm font-bold transition-colors disabled:opacity-60"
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
              className="font-bold text-[#59358C] hover:text-[#24123F] inline-flex items-center gap-1"
            >
              <span>Qeydiyyatdan keçin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthLoginPage() {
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
      <ReaderLoginForm />
    </Suspense>
  );
}
