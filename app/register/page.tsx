"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Briefcase,
  Building,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { readerRegister } from "@/services/reader-auth-service";

export default function ReaderRegisterPage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("+994 ");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState<"Tələbə" | "Müəllim">("Tələbə");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successInfo, setSuccessInfo] = useState<{ message: string } | null>(null);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    setErrorMessage(null);

    if (!firstName.trim() || firstName.trim().length < 2) {
      errors.firstName = "Ad minimum 2 simvoldan ibarət olmalıdır.";
    }
    if (!lastName.trim() || lastName.trim().length < 2) {
      errors.lastName = "Soyad minimum 2 simvoldan ibarət olmalıdır.";
    }
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 9) {
      errors.phone = "Düzgün mobil telefon nömrəsi daxil edin (məs: +994 50 123 45 67).";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      errors.email = "Düzgün e-poçt formatı daxil edin (məs: ad.soyad@ldptm.edu.az).";
    }
    if (!department.trim()) {
      errors.department = "Qrup və ya Şöbə qeyd edilməlidir.";
    }
    if (!password || password.length < 6) {
      errors.password = "Şifrə minimum 6 simvol olmalıdır.";
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = "Şifrə və şifrənin təkrarı bir-biri ilə uyğun gəlmir.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await readerRegister({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        department: department.trim(),
        category,
        password,
        confirmPassword,
      });

      if (!res.success) {
        setErrorMessage(res.error || "Qeydiyyat zamanı xəta baş verdi.");
        setIsSubmitting(false);
        return;
      }

      setSuccessInfo({
        message: "Qeydiyyat tamamlandı! Hesabınız kitabxanaçı təsdiqindən sonra aktivləşəcək.",
      });

      setTimeout(() => {
        router.push("/auth/login?registered=1");
      }, 2000);
    } catch (err: any) {
      setErrorMessage(err?.message || "Gözlənilməz şəbəkə xətası baş verdi.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4FC] text-[#21172D] flex flex-col lg:flex-row">
      {/* Floating Success Notification */}
      {successInfo && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 animate-fade-up">
          <div className="bg-[#24123F] text-[#FFFFFF] p-4 border border-[#7651B5] shadow-2xl flex items-start gap-3.5">
            <div className="p-2 bg-emerald-600 text-white flex-shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold">{successInfo.message}</h4>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-[#D8C9EF]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Giriş səhifəsinə yönləndirilirsiniz...</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Left Deep Purple Institutional Column */}
      <aside className="lg:w-4/12 bg-[#24123F] text-[#FFFFFF] p-8 sm:p-10 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#38205C]">
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <Link href="/" className="focus:outline-none">
              <BrandLogo variant="light" size="md" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D8C9EF] hover:text-[#FFFFFF]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Əsas səhifə</span>
            </Link>
          </div>

          <div className="space-y-4 pt-2 lg:pt-8">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#A88BD7] block">
              Lənkəran Dövlət Peşə Təhsil Mərkəzi
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[#FFFFFF]">
              Yeni oxucu qeydiyyatı
            </h1>
            <p className="text-xs sm:text-sm text-[#D8C9EF]/85 leading-relaxed">
              Mərkəzin tələbə və müəllim heyəti qeydiyyatdan keçərək elektron kataloqa, rəqəmsal tədris resurslarına və kitab rezervasiyası xidmətlərinə qoşula bilər.
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#38205C] text-xs text-[#D8C9EF]">
            <div className="flex items-start gap-3">
              <span className="font-mono text-[11px] font-bold text-[#A88BD7]">01</span>
              <span>Məlumatlarınızı daxil edib oxucu bileti sorğusu göndərin.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-[11px] font-bold text-[#A88BD7]">02</span>
              <span>Kitabxanaçı təsdiqindən sonra fiziki kitab istiqrazı aktivləşir.</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="font-mono text-[11px] font-bold text-[#A88BD7]">03</span>
              <span>Elektron resurslara və rəf axtarışına dərhal giriş əldə edin.</span>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-[#38205C] text-xs text-[#A88BD7]">
          E-KİTABXANA © 2026
        </div>
      </aside>

      {/* Right Registration Form */}
      <main className="lg:w-8/12 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E9E1F1] p-6 sm:p-10 shadow-[0_20px_50px_-24px_rgba(36,18,63,0.14)]">
          <div className="mb-6 pb-4 border-b border-[#E9E1F1]">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7651B5] block mb-1">
              E-KİTABXANA • Oxucu Anketi
            </span>
            <h2 className="font-display text-2xl font-bold text-[#21172D]">
              Qeydiyyat məlumatları
            </h2>
          </div>

          {errorMessage && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  Ad <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    placeholder="Adınız"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (fieldErrors.firstName) setFieldErrors({ ...fieldErrors, firstName: "" });
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.firstName
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
                  />
                </div>
                {fieldErrors.firstName && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  Soyad <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    placeholder="Soyadınız"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (fieldErrors.lastName) setFieldErrors({ ...fieldErrors, lastName: "" });
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.lastName
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
                  />
                </div>
                {fieldErrors.lastName && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.lastName}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  Mobil telefon nömrəsi <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    placeholder="+994 50 000 00 00"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: "" });
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.phone
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  E-poçt ünvanı <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    placeholder="ad.soyad@ldptm.edu.az"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: "" });
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.email
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.email}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-2">
                İstifadəçi kateqoriyası <span className="text-rose-600">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCategory("Tələbə")}
                  className={`flex items-center justify-center gap-2.5 py-2.5 px-4 border text-xs sm:text-sm font-bold transition-all ${
                    category === "Tələbə"
                      ? "bg-[#24123F] border-[#24123F] text-[#FFFFFF]"
                      : "bg-[#F7F4FC] border-[#E9E1F1] text-[#756B82] hover:text-[#21172D]"
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Tələbə</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory("Müəllim")}
                  className={`flex items-center justify-center gap-2.5 py-2.5 px-4 border text-xs sm:text-sm font-bold transition-all ${
                    category === "Müəllim"
                      ? "bg-[#24123F] border-[#24123F] text-[#FFFFFF]"
                      : "bg-[#F7F4FC] border-[#E9E1F1] text-[#756B82] hover:text-[#21172D]"
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Müəllim</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                Qrup və ya Şöbə <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  placeholder={
                    category === "Müəllim"
                      ? "Məs: Kompüter texnologiyaları kafedrası"
                      : "Məs: Qrup 204 və ya Aqronomluq ixtisası"
                  }
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    if (fieldErrors.department) setFieldErrors({ ...fieldErrors, department: "" });
                  }}
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                    fieldErrors.department
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                  }`}
                />
              </div>
              {fieldErrors.department && (
                <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.department}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  Şifrə <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Min. 6 simvol"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: "" });
                    }}
                    className={`w-full pl-10 pr-10 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.password
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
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
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#21172D] uppercase tracking-[0.08em] mb-1.5">
                  Şifrənin təkrarı <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#756B82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    placeholder="Şifrəni təkrarlayın"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors({ ...fieldErrors, confirmPassword: "" });
                    }}
                    className={`w-full pl-10 pr-10 py-2.5 text-sm bg-[#F7F4FC] border text-[#21172D] placeholder-[#756B82]/70 focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 transition-all ${
                      fieldErrors.confirmPassword
                        ? "border-rose-400 focus:ring-rose-200"
                        : "border-[#E9E1F1] focus:border-[#7651B5] focus:ring-[#D8C9EF]/60"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#756B82] hover:text-[#24123F]"
                    aria-label={showConfirmPassword ? "Şifrəni gizlə" : "Şifrəni göstər"}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-600 font-medium">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !!successInfo}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-sm font-bold transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Qeydiyyat aparılır...</span>
                  </>
                ) : (
                  <>
                    <span>Qeydiyyatdan keç</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E9E1F1] flex items-center justify-between text-xs">
            <span className="text-[#756B82]">Artıq hesabınız var?</span>
            <Link
              href="/auth/login"
              className="font-bold text-[#59358C] hover:text-[#24123F] inline-flex items-center gap-1"
            >
              <span>Daxil olun</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
