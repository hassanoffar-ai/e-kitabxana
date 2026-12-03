/**
 * Peşə Kitabxanası - Oxucu və Dövriyyə Servisi (PHP + MySQL REST API)
 */

import { apiRequest } from "./api-client";

export type ReaderCategory = "Tələbə" | "Müəllim" | "Əməkdaş";
export type ReaderRole = "student" | "teacher" | "staff";
export type UserAccessRole = "reader" | "librarian";
export type ReaderStatus =
  | "pending"
  | "active"
  | "blocked"
  | "Aktiv"
  | "Borclu"
  | "Bloklanıb";
export type LoanStatus = "Aktiv" | "Qaytarılıb" | "Gecikib";
export type ReservationStatus =
  | "Gözləyir"
  | "Nüsxə ayrıldı"
  | "Ləğv edildi"
  | "Tamamlandı";

export interface Reader {
  id: string;
  ticketNumber: string;
  firstName: string;
  lastName: string;
  fatherName?: string;
  category: ReaderCategory;
  role?: ReaderRole;
  accessRole?: UserAccessRole;
  department: string;
  specialty?: string;
  courseYear?: string;
  position?: string;
  phone: string;
  email: string;
  password?: string;
  maxBookLimit: number;
  status: ReaderStatus;
  registeredDate: string;
  notes?: string;
}

export function mapCategoryToRole(category: ReaderCategory): ReaderRole {
  if (category === "Müəllim") return "teacher";
  if (category === "Əməkdaş") return "staff";
  return "student";
}

export function isReaderPending(status: ReaderStatus | string): boolean {
  return status === "pending" || status === "Təsdiq gözləyir";
}

export function isReaderActive(status: ReaderStatus | string): boolean {
  return status === "active" || status === "Aktiv";
}

export function isReaderBlocked(status: ReaderStatus | string): boolean {
  return status === "blocked" || status === "Bloklanıb";
}

export interface Loan {
  id: string;
  readerId: string;
  readerName: string;
  readerTicket: string;
  readerRole?: ReaderRole;
  readerCategory?: ReaderCategory;
  specialty?: string;
  courseYear?: string;
  position?: string;
  readerTypeSnapshot?: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  copyId: string;
  inventoryNumber: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: LoanStatus;
  conditionAtIssue: string;
  conditionAtReturn?: string;
  notes?: string;
}

export interface Reservation {
  id: string;
  readerId: string;
  readerName: string;
  readerTicket: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  reservedDate: string;
  queuePosition: number;
  status: ReservationStatus;
  assignedCopyId?: string;
  assignedInventoryNumber?: string;
}

export interface IssueBookInput {
  readerId: string;
  copyId: string;
  dueDays?: number;
  customDueDate?: string;
  notes?: string;
  readerType?: "Tələbə" | "Müəllim";
  specialty?: string;
  courseYear?: string;
  position?: string;
}

export interface ReturnBookInput {
  loanId: string;
  conditionAtReturn: "Əla" | "Yaxşı" | "Təmirə ehtiyac var" | "Yararsız";
  notes?: string;
}

// ------------------- OXUCULAR (READERS) ------------------- //

export async function getReaders(): Promise<Reader[]> {
  return apiRequest<Reader[]>("/readers");
}

export async function getReaderById(id: string): Promise<Reader | null> {
  try {
    return await apiRequest<Reader>(`/readers/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export async function getReaderByEmail(email: string): Promise<Reader | null> {
  try {
    const readers = await getReaders();
    const normalized = email.trim().toLowerCase();
    return readers.find((r) => r.email?.trim().toLowerCase() === normalized) || null;
  } catch {
    return null;
  }
}

export async function getReaderByTicketNumber(ticketNumber: string): Promise<Reader | null> {
  try {
    const readers = await getReaders();
    const normalized = ticketNumber.trim().toUpperCase();
    return readers.find((r) => r.ticketNumber?.trim().toUpperCase() === normalized) || null;
  } catch {
    return null;
  }
}

export async function generateNextTicketNumber(): Promise<string> {
  try {
    const data = await apiRequest<{ ticketNumber: string }>("/readers/next-ticket");
    return data.ticketNumber;
  } catch {
    return `OX-${Math.floor(1000 + Math.random() * 9000)}`;
  }
}

export async function createReader(
  input: Omit<Reader, "id" | "registeredDate"> & { ticketNumber?: string }
): Promise<Reader> {
  return apiRequest<Reader>("/readers", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function approveReader(id: string): Promise<Reader> {
  return updateReader(id, { status: "active" });
}

export async function updateReader(id: string, updates: Partial<Reader>): Promise<Reader> {
  return apiRequest<Reader>(`/readers/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: updates,
    emitUpdate: true,
  });
}

export async function deleteReader(id: string): Promise<void> {
  await apiRequest(`/readers/${encodeURIComponent(id)}`, {
    method: "DELETE",
    emitUpdate: true,
  });
}

// ------------------- KİTAB VERİLMƏSİ (LOANS) ------------------- //

export async function getLoans(filter?: { status?: LoanStatus; readerId?: string }): Promise<Loan[]> {
  const qs = new URLSearchParams();
  if (filter?.status) qs.set("status", filter.status);
  if (filter?.readerId) qs.set("readerId", filter.readerId);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<Loan[]>(`/loans${suffix}`);
}

export async function getMyReaderLoans(): Promise<Loan[]> {
  return apiRequest<Loan[]>("/reader/loans", { portal: "reader" });
}

export async function issueBook(input: IssueBookInput): Promise<Loan> {
  return apiRequest<Loan>("/loans/issue", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function returnBook(input: ReturnBookInput): Promise<Loan> {
  return apiRequest<Loan>("/loans/return", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

// ------------------- REZERVASIYALAR (RESERVATIONS) ------------------- //

export async function getReservations(): Promise<Reservation[]> {
  return apiRequest<Reservation[]>("/reservations");
}

export async function getMyReaderReservations(): Promise<Reservation[]> {
  return apiRequest<Reservation[]>("/reader/reservations", { portal: "reader" });
}

export async function createReservation(input: {
  readerId: string;
  bookId: string;
}): Promise<Reservation> {
  return apiRequest<Reservation>("/reservations", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  assignedCopy?: { copyId: string; inventoryNumber: string }
): Promise<Reservation> {
  return apiRequest<Reservation>(`/reservations/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: {
      status,
      copyId: assignedCopy?.copyId,
      inventoryNumber: assignedCopy?.inventoryNumber,
    },
    emitUpdate: true,
  });
}
