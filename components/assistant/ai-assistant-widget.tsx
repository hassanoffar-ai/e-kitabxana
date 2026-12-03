"use client";

import React, { useState } from "react";
import { BookOpen, X, Send, MapPin, Loader2, Compass } from "lucide-react";
import { askAiAssistant, AiChatMessage } from "@/services/ai-assistant-service";
import { PortalScope } from "@/services/api-client";

interface AiAssistantWidgetProps {
  portal?: PortalScope;
}

export function AiAssistantWidget({ portal = "admin" }: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: "welcome",
      sender: "ai",
      text: "Salam! Mən E-KİTABXANA fond köməkçisiyəm. Kitab adı, müəllif və ya mövzu yazın — real fonddan mövcud nüsxələri və rəf ünvanlarını göstərim.",
      timestamp: "",
    },
  ]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery("");
    setIsLoading(true);

    try {
      const res = await askAiAssistant(trimmed, portal);
      const aiMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        sender: "ai",
        text: res.answer,
        timestamp: new Date().toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" }),
        recommendedBooks: res.recommendedBooks,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: "ai",
          text: err?.message || "Sorğu icra olunarkən xəta baş verdi.",
          timestamp: "",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 print:hidden">
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[390px] h-[480px] bg-[#FFFFFF] border border-[#E9E1F1] shadow-[0_24px_60px_-20px_rgba(36,18,63,0.35)] flex flex-col overflow-hidden animate-soft-scale">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#24123F] text-[#FFFFFF] flex items-center justify-between border-b border-[#38205C]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#59358C] border border-[#A88BD7]/40 flex items-center justify-center">
                <Compass className="w-4 h-4 text-[#D8C9EF]" />
              </div>
              <div>
                <h4 className="text-xs font-bold tracking-wider uppercase">E-KİTABXANA Köməkçi</h4>
                <p className="text-[10px] text-[#D8C9EF]">Canlı fond və rəf axtarışı</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-[#D8C9EF] hover:text-[#FFFFFF] hover:bg-[#38205C] transition-colors"
              aria-label="Köməkçini bağla"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7F4FC] text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#59358C] text-[#FFFFFF]"
                      : "bg-[#FFFFFF] border border-[#E9E1F1] text-[#21172D]"
                  }`}
                >
                  <p>{m.text}</p>
                </div>

                {m.recommendedBooks && m.recommendedBooks.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-full max-w-[92%]">
                    {m.recommendedBooks.map((book) => (
                      <div
                        key={book.id}
                        className="p-2.5 bg-[#FFFFFF] border border-[#D8C9EF] space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-bold text-[#21172D]">
                            <BookOpen className="w-3.5 h-3.5 text-[#7651B5] flex-shrink-0" />
                            <span className="line-clamp-1">{book.title}</span>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold flex-shrink-0 ${
                              book.availableCount > 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {book.availableCount} nüsxə
                          </span>
                        </div>
                        <div className="text-[11px] text-[#756B82]">{book.author}</div>
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-[#59358C]">
                          <MapPin className="w-3 h-3" />
                          <span>{book.initialShelf}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-[#756B82] text-xs px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7651B5]" />
                <span>Fondda axtarılır...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-2.5 bg-[#FFFFFF] border-t border-[#E9E1F1] flex items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Kitab və ya mövzu axtarın..."
              className="flex-1 px-3 py-2 text-xs bg-[#F7F4FC] border border-[#E9E1F1] text-[#21172D] placeholder-[#756B82] focus:outline-none focus:border-[#7651B5]"
            />
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="p-2 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] disabled:opacity-50 transition-colors"
              aria-label="Göndər"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        title="E-KİTABXANA Köməkçi"
        className="w-12 h-12 bg-[#24123F] hover:bg-[#38205C] text-[#FFFFFF] border border-[#7651B5]/60 shadow-lg flex items-center justify-center transition-transform hover:scale-105"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Compass className="w-5 h-5 text-[#D8C9EF]" />}
      </button>
    </div>
  );
}
