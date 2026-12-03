"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useAuth } from "@/lib/auth-context";

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/dashboard";

  const { login, user, isStaff, isLoading: isAuthLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthLoading && (user || isStaff)) {
      router.push(redirectTarget);
    }
  }, [user, isStaff, isAuthLoading, redirectTarget, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage("Zəhmət olmasa administrator e-poçtunu daxil edin.");
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage("Şifrə minimum 6 simvoldan ibarət olmalıdır.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await login(cleanEmail, password, "admin");

      if (!res.success) {
        setErrorMessage(
          res.error || "Giriş icazəsi yoxdur və ya məlumatlar yanlışdır."
        );
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage(
        "Administrator təsdiqləndi! İdarəetmə panelinə yönləndirilirsiniz..."
      );

      setTimeout(() => {
        router.push(redirectTarget);
      }, 450);
    } catch (err: any) {
      setErrorMessage(err?.message || "Giriş zamanı xəta baş verdi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#24123F] text-[#FFFFFF] flex flex-col lg:flex-row">
      {/* Left Institutional Brand Showcase */}
      <aside className="lg:w-5/12 bg-[#24123F] p-8 sm:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#38205C]">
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
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#38205C] border border-[#59358C] text-[11px] font-bold uppercase tracking-[0.14em] text-[#D8C9EF]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A88BD7]" />
              <span>İdarəetmə Portalı</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[#FFFFFF]">
              Kitabxana və Fond İdarəetmə Paneli
            </h1>

            <p className="text-sm text-[#D8C9EF]/85 leading-relaxed max-w-md">
              Lənkəran Dövlət Peşə Təhsil Mərkəzinin kitab fondu, nüsxə inventarı, oxucu uçotu və rəqəmsal resurs arxivi üzrə inzibati idarəetmə sistemi.
            </p>
          </div>

          <div className="pt-6 border-t border-[#38205C] grid grid-cols-2 gap-4 text-xs text-[#D8C9EF]">
            <div>
              <span className="text-[10px] uppercase tracking-[0.12em] text-[#A88BD7] block font-bold">
                Məhsul
              </span>
              <span className="font-display font-bold text-sm text-[#FFFFFF] mt-0.5 block">
                E-KİTABXANA
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.12em] text-[#A88BD7] block font-bold">
                Müəssisə
              </span>
              <span className="font-semibold text-xs text-[#FFFFFF] mt-0.5 block">
                Lənkəran Dövlət Peşə Təhsil Mərkəzi
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-[#38205C] text-xs text-[#A88BD7]">
          E-KİTABXANA © 2026 • Təhlükəsiz Administrator Girişi
        </div>
      </aside>

      {/* Right Login Surface */}
      <main className="lg:w-7/12 bg-[#F7F4FC] text-[#21172D] flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E9E1F1] p-7 sm:p-10 shadow-[0_24px_60px_-24px_rgba(36,18,63,0.2)]">
          <div className="mb-6 pb-5 border-b border-[#E9E1F1]">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7651B5] block mb-1">
              Kitabxanaçı / Admin Girişi
            </span>
            <h2 className="font-display text-2xl font-bold text-[#21172D]">
              İnzibati hesaba daxil olun
            </h2>
          </div>

          {successMessage && (
            <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                Admin E-poçtu
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@ldptm.edu.az"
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

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 text-sm font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] active:bg-[#24123F] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Yoxlanılır...</span>
                  </>
                ) : (
                  <>
                    <span>Daxil ol</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E9E1F1] text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-[#756B82] hover:text-[#24123F] transition-colors inline-flex items-center gap-1.5 group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Oxucu portalına qayıt</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DedicatedAdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#24123F] flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#D8C9EF] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-medium text-[#D8C9EF]">E-KİTABXANA yüklənir...</p>
          </div>
        </div>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}
