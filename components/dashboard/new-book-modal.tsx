"use client";

import React, { useState } from "react";
import { X, Plus, BookOpen, Layers, CheckCircle2 } from "lucide-react";

interface NewBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (book: {
    title: string;
    author: string;
    category: string;
    copies: number;
  }) => void;
}

export function NewBookModal({ isOpen, onClose, onSubmit }: NewBookModalProps) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Texniki");
  const [copies, setCopies] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;

    onSubmit({
      title: title.trim(),
      author: author.trim(),
      category,
      copies: Number(copies) || 1,
    });

    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setTitle("");
      setAuthor("");
      setCopies(1);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#24123F]/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#FFFFFF] border border-[#E9E1F1] shadow-2xl overflow-hidden z-10 animate-soft-scale">
        <div className="px-6 py-4 bg-[#24123F] text-[#FFFFFF] flex items-center justify-between border-b border-[#38205C]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#59358C] border border-[#A88BD7]/40 flex items-center justify-center text-[#FFFFFF]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#FFFFFF]">
                Yeni Kitab Əlavə Et
              </h3>
              <p className="text-xs text-[#D8C9EF]">
                Fondun kataloquna yeni nəşr qeydiyyatı
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#D8C9EF] hover:text-[#FFFFFF] hover:bg-[#38205C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
              Kitab uğurla qeydiyyata alındı
            </h4>
            <p className="text-xs text-[#756B82]">
              Statistikalar və fond göstəriciləri yeniləndi.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#21172D] mb-1.5">
                Kitabın Adı <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Məs: İnformasiya Texnologiyalarının Əsasları"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82]/70 focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#21172D] mb-1.5">
                Müəllif(lər) <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Məs: Əli Məmmədov"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82]/70 focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#21172D] mb-1.5">
                  Kateqoriya / Sahə
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
                >
                  <option value="Texniki">Texniki</option>
                  <option value="Dərslik">Dərslik</option>
                  <option value="Bədii">Bədii</option>
                  <option value="Elmi">Elmi</option>
                  <option value="Tarixi">Tarixi</option>
                  <option value="Digər">Digər</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#21172D] mb-1.5">
                  Fiziki Nüsxə Sayı
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    value={copies}
                    onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF] transition-all"
                  />
                  <Layers className="w-4 h-4 text-[#756B82] absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E9E1F1] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-[#756B82] hover:text-[#21172D] hover:bg-[#F7F4FC] transition-colors"
              >
                İmtina
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Fonda Əlavə Et</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
