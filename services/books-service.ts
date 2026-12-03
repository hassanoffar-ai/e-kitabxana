/**
 * Peşə Kitabxanası - Kitab Fondu və Fiziki Nüsxələr Servisi (PHP + MySQL REST API)
 */

import { apiRequest } from "./api-client";

export type BookLanguage = "Azərbaycan" | "Rus" | "İngilis" | "Türk" | "Digər";

export type CopyCondition = "Əla" | "Yaxşı" | "Təmirə ehtiyac var" | "Yararsız";

export type CopyStatus = "Fondda" | "Oxucuda" | "Silinib" | "İtmiş";

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  udk?: string;
  category: string;
  publisher?: string;
  year?: number | string;
  pages?: number;
  language: BookLanguage;
  copiesCount: number;
  availableCount: number;
  initialShelf: string;
  description?: string;
  isArchived?: boolean;
  createdAt: string;
}

export interface BookCopy {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  inventoryNumber: string;
  barcode?: string;
  shelfLocation: string;
  condition: CopyCondition;
  status: CopyStatus;
  addedDate: string;
  lastAuditDate?: string;
  auditStatus?: "Yoxlanılıb" | "Gözləyir";
}

export interface CreateBookInput {
  title: string;
  author: string;
  isbn?: string;
  udk?: string;
  category: string;
  publisher?: string;
  year?: number | string;
  pages?: number;
  language: BookLanguage;
  initialShelf: string;
  description?: string;
  initialCopiesCount: number;
  inventoryPrefix?: string;
  inventoryStartNumber?: number;
}

export interface InventoryAuditItem {
  id: string;
  auditId: string;
  copyId: string;
  inventoryNumber: string;
  bookTitle: string;
  bookAuthor: string;
  previousStatus: string;
  newStatus: string;
  previousCondition: string;
  newCondition: string;
  shelfLocation: string;
  verifiedBy?: string;
  verifiedAt: string;
  verifiedAtDisplay: string;
  notes?: string;
}

export async function getBooks(params?: {
  q?: string;
  category?: string;
  language?: string;
  onlyAvailable?: boolean;
}): Promise<Book[]> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set("q", params.q);
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.language && params.language !== "all") qs.set("language", params.language);
  if (params?.onlyAvailable) qs.set("onlyAvailable", "1");

  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<Book[]>(`/books${suffix}`);
}

export async function getBookById(id: string): Promise<Book | null> {
  try {
    return await apiRequest<Book>(`/books/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export async function getCopies(bookId?: string): Promise<BookCopy[]> {
  const qs = bookId ? `?bookId=${encodeURIComponent(bookId)}` : "";
  return apiRequest<BookCopy[]>(`/copies${qs}`);
}

export async function createBook(
  input: CreateBookInput
): Promise<{ book: Book; copies: BookCopy[] }> {
  return apiRequest<{ book: Book; copies: BookCopy[] }>("/books", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function updateBook(id: string, updates: Partial<Book>): Promise<Book> {
  return apiRequest<Book>(`/books/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: updates,
    emitUpdate: true,
  });
}

export async function deleteBook(id: string, archiveOnly = false): Promise<void> {
  const qs = archiveOnly ? "?archive=1" : "";
  await apiRequest(`/books/${encodeURIComponent(id)}${qs}`, {
    method: "DELETE",
    emitUpdate: true,
  });
}

export async function createCopy(input: {
  bookId: string;
  inventoryNumber?: string;
  barcode?: string;
  shelfLocation?: string;
  condition?: CopyCondition;
  status?: CopyStatus;
}): Promise<BookCopy> {
  return apiRequest<BookCopy>("/copies", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function updateCopy(id: string, updates: Partial<BookCopy>): Promise<BookCopy> {
  return apiRequest<BookCopy>(`/copies/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: updates,
    emitUpdate: true,
  });
}

export async function deleteCopy(id: string): Promise<void> {
  await apiRequest(`/copies/${encodeURIComponent(id)}`, {
    method: "DELETE",
    emitUpdate: true,
  });
}

export async function verifyAuditCopy(
  id: string,
  options: {
    condition?: CopyCondition;
    shelfLocation?: string;
    status?: CopyStatus;
    notes?: string;
  }
): Promise<BookCopy> {
  return apiRequest<BookCopy>("/inventory/verify", {
    method: "POST",
    body: {
      copyId: id,
      ...options,
    },
    emitUpdate: true,
  });
}

export async function getInventoryHistory(limit = 50): Promise<InventoryAuditItem[]> {
  return apiRequest<InventoryAuditItem[]>(`/inventory/history?limit=${limit}`);
}
