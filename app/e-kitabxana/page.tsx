"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Laptop,
  Plus,
  Search,
  Download,
  FileText,
  Eye,
  Edit2,
  Trash2,
} from "lucide-react";
import {
  DigitalResource,
  getDigitalResources,
  deleteDigitalResource,
  downloadDigitalResource,
} from "@/services/digital-library-service";
import { AddResourceModal } from "@/components/digital/add-resource-modal";
import { DocumentPreviewModal } from "@/components/digital/document-preview-modal";

export default function EKitabxanaPage() {
  const [resources, setResources] = useState<DigitalResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<DigitalResource | null>(null);
  const [previewResource, setPreviewResource] = useState<DigitalResource | null>(null);

  const fetchResources = async () => {
    setIsLoading(true);
    try {
      const data = await getDigitalResources();
      setResources(data);
    } catch (err) {
      console.error("Elektron resurslar yüklənərkən xəta:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
    const handleUpdate = () => fetchResources();
    window.addEventListener("libra-data-updated", handleUpdate);
    return () => window.removeEventListener("libra-data-updated", handleUpdate);
  }, []);

  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    resources.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [resources]);

  const filteredResources = useMemo(() => {
    return resources.filter((r) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q));

      const matchesFormat = selectedFormat === "all" || r.format === selectedFormat;
      const matchesCategory = selectedCategory === "all" || r.category === selectedCategory;

      return matchesSearch && matchesFormat && matchesCategory;
    });
  }, [resources, searchQuery, selectedFormat, selectedCategory]);

  const handleDownloadClick = async (res: DigitalResource) => {
    await downloadDigitalResource(res);
    fetchResources();
  };

  const handleDeleteResource = async (res: DigitalResource) => {
    if (confirm(`"${res.title}" adlı elektron resursu silmək istəyirsiniz?`)) {
      await deleteDigitalResource(res.id);
      fetchResources();
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#E9E1F1]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7651B5] block mb-1">
            E-KİTABXANA • Rəqəmsal Arxiv
          </span>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#21172D]">
              Elektron Resurslar
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#D8C9EF] text-[#59358C] text-xs font-bold">
              {resources.length} resurs
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#756B82] mt-1">
            Lənkəran Dövlət Peşə Təhsil Mərkəzinin rəqəmsal dərslik, metodiki vəsait və sənəd fondu
          </p>
        </div>

        <button
          onClick={() => {
            setEditingResource(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Elektron Resurs</span>
        </button>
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
              placeholder="Resurs adı, müəllif və ya mövzu axtarın..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5] focus:bg-[#FFFFFF]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] font-semibold focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün Formatlar</option>
              <option value="PDF">PDF Sənədləri</option>
              <option value="EPUB">EPUB E-Kitablar</option>
              <option value="DOCX">Word (.docx)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] focus:outline-none focus:border-[#7651B5]"
            >
              <option value="all">Bütün İxtisaslar</option>
              {categoriesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B82] pt-1">
          <span>
            Göstərilən resurs sayı: <strong className="text-[#21172D]">{filteredResources.length}</strong> / {resources.length}
          </span>
          {(searchQuery || selectedFormat !== "all" || selectedCategory !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedFormat("all");
                setSelectedCategory("all");
              }}
              className="text-[#59358C] hover:underline font-semibold"
            >
              Filtrləri sıfırla
            </button>
          )}
        </div>
      </div>

      {/* Resource List / Grid */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-12 text-center text-[#756B82] text-sm">
          Elektron resurslar yüklənir...
        </div>
      ) : resources.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 sm:p-14 text-center flex flex-col items-center justify-center min-h-[340px]">
          <div className="w-14 h-14 bg-[#F7F4FC] border border-[#D8C9EF] flex items-center justify-center text-[#59358C] mb-4">
            <Laptop className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#21172D] mb-1">
            Elektron fondda hələ rəqəmsal resurs yerləşdirilməyib
          </h3>
          <p className="text-xs sm:text-sm text-[#756B82] max-w-md mx-auto leading-relaxed mb-6">
            Mərkəzin tələbələri üçün rəqəmsal dərsliklər, PDF təlimat və laboratoriya vəsaitləri yükləyərək onlayn oxuma və yükləmə imkanı yaradın.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] text-xs sm:text-sm font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>İlk elektron resursu əlavə et</span>
          </button>
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E9E1F1] p-10 text-center flex flex-col items-center justify-center">
          <Search className="w-7 h-7 text-[#7651B5] mb-3" />
          <h4 className="font-display text-base font-bold text-[#21172D] mb-1">
            Axtarışa uyğun elektron resurs tapılmadı
          </h4>
          <p className="text-xs text-[#756B82] max-w-sm mb-4">
            Açar sözləri dəyişərək və ya tətbiq olunmuş format filtrlərini sıfırlayaraq yenidən yoxlayın.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedFormat("all");
              setSelectedCategory("all");
            }}
            className="px-4 py-2 text-xs font-bold text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C]"
          >
            Bütün filtrləri sıfırla
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#E9E1F1] border border-[#E9E1F1]">
          {filteredResources.map((res) => (
            <div
              key={res.id}
              className="bg-[#FFFFFF] p-6 hover:bg-[#F7F4FC]/60 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="px-2 py-0.5 font-mono font-bold text-[10px] tracking-wider bg-[#24123F] text-[#FFFFFF]">
                    {res.format} • {res.fileSize}
                  </span>
                  <span className="text-[10px] text-[#756B82] font-mono">
                    {res.downloadCount ?? res.downloadsCount ?? 0} endirmə
                  </span>
                </div>

                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-12 bg-[#59358C] text-[#FFFFFF] flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      onClick={() => setPreviewResource(res)}
                      className="font-display text-base font-bold text-[#21172D] line-clamp-2 leading-snug group-hover:text-[#59358C] transition-colors cursor-pointer"
                      title={res.title}
                    >
                      {res.title}
                    </h3>
                    <p className="text-xs text-[#756B82] mt-0.5 truncate">{res.author}</p>
                  </div>
                </div>

                <span className="inline-block px-2.5 py-0.5 text-[10px] font-bold bg-[#F7F4FC] text-[#59358C] border border-[#E9E1F1] mb-2 truncate max-w-full">
                  {res.category}
                </span>

                {res.description && (
                  <p className="text-xs text-[#756B82] line-clamp-2 leading-relaxed">
                    {res.description}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#E9E1F1] flex items-center justify-between gap-2 mt-4">
                <span className="text-[10px] text-[#756B82] font-mono">
                  {res.uploadDate}
                </span>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1 border-r border-[#E9E1F1] pr-1.5 mr-0.5">
                    <button
                      onClick={() => {
                        setEditingResource(res);
                        setIsAddModalOpen(true);
                      }}
                      className="p-1.5 text-[#756B82] hover:text-[#24123F] hover:bg-[#F7F4FC]"
                      title="Redaktə et"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteResource(res)}
                      className="p-1.5 text-[#756B82] hover:text-rose-700 hover:bg-rose-50"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => setPreviewResource(res)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#F7F4FC] hover:bg-[#D8C9EF]/40 text-[#59358C] border border-[#D8C9EF] text-xs font-bold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Baxış</span>
                  </button>

                  <button
                    onClick={() => handleDownloadClick(res)}
                    className="p-1.5 text-[#FFFFFF] bg-[#59358C] hover:bg-[#38205C] transition-colors"
                    title="Yüklə"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AddResourceModal
        isOpen={isAddModalOpen}
        editResource={editingResource}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingResource(null);
        }}
        onSuccess={fetchResources}
      />

      <DocumentPreviewModal
        isOpen={Boolean(previewResource)}
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
      />
    </div>
  );
}
