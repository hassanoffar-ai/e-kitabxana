"use client";

import { apiRequest, getAuthToken, setAuthTokens } from "./api-client";

export interface ReaderSession {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  ticketNumber: string;
  category: "Tələbə" | "Müəllim";
  role: "student" | "teacher";
  accessRole: "reader";
  status: "pending" | "active" | "blocked";
  department: string;
  phone: string;
  maxBookLimit: number;
}

const SESSION_KEY_READER = "libra_reader_session_profile";

export function isClient(): boolean {
  return typeof window !== "undefined";
}

export function getStoredReaderSession(): ReaderSession | null {
  if (!isClient()) return null;
  try {
    const token = getAuthToken("reader");
    const raw = window.sessionStorage.getItem(SESSION_KEY_READER);
    if (token && raw) {
      return JSON.parse(raw) as ReaderSession;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveReaderSession(session: ReaderSession): void {
  if (!isClient()) return;
  try {
    window.sessionStorage.setItem(SESSION_KEY_READER, JSON.stringify(session));
    window.dispatchEvent(new CustomEvent("libra-reader-session-updated"));
  } catch (err) {
    console.error("Reader sessiyası saxlanılarkən xəta:", err);
  }
}

export function clearReaderSession(): void {
  if (!isClient()) return;
  try {
    window.sessionStorage.removeItem(SESSION_KEY_READER);
    setAuthTokens("reader", null, null);
    window.dispatchEvent(new CustomEvent("libra-reader-session-updated"));
  } catch (err) {
    console.error("Reader sessiyası təmizlənərkən xəta:", err);
  }
}

export async function verifyReaderSession(): Promise<ReaderSession | null> {
  try {
    const data = await apiRequest<{
      authenticated: boolean;
      actorType: string;
      csrfToken?: string;
      user: any;
    }>("/auth/me?portal=reader", { portal: "reader" });

    if (data?.authenticated && data.actorType === "reader" && data.user) {
      const u = data.user;
      const category: "Tələbə" | "Müəllim" = u.category === "Müəllim" ? "Müəllim" : "Tələbə";
      const session: ReaderSession = {
        id: u.id,
        email: u.email || "",
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        ticketNumber: u.ticketNumber || "",
        category,
        role: category === "Müəllim" ? "teacher" : "student",
        accessRole: "reader",
        status: (u.status === "Aktiv" ? "active" : u.status === "Bloklanıb" ? "blocked" : u.status) || "pending",
        department: u.department || "",
        phone: u.phone || "",
        maxBookLimit: Number(u.maxBookLimit || (category === "Müəllim" ? 10 : 5)),
      };
      saveReaderSession(session);
      if (data.csrfToken) {
        const tok = getAuthToken("reader");
        if (tok) setAuthTokens("reader", tok, data.csrfToken);
      }
      return session;
    }
  } catch {
    clearReaderSession();
  }
  return null;
}

export async function readerLogin(
  email: string,
  pass: string
): Promise<{ success: boolean; error?: string; reader?: ReaderSession }> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !pass) {
    return { success: false, error: "Zəhmət olmasa e-poçt və şifrəni daxil edin." };
  }

  try {
    const data = await apiRequest<{
      token: string;
      csrfToken: string;
      reader: any;
    }>("/auth/reader/login", {
      method: "POST",
      portal: "reader",
      body: { email: cleanEmail, password: pass },
    });

    const r = data.reader;
    const category: "Tələbə" | "Müəllim" = r.category === "Müəllim" ? "Müəllim" : "Tələbə";
    const session: ReaderSession = {
      id: r.id,
      email: r.email || cleanEmail,
      firstName: r.firstName || "",
      lastName: r.lastName || "",
      ticketNumber: r.ticketNumber || "",
      category,
      role: category === "Müəllim" ? "teacher" : "student",
      accessRole: "reader",
      status: (r.status === "Aktiv" ? "active" : r.status === "Bloklanıb" ? "blocked" : r.status) || "pending",
      department: r.department || "",
      phone: r.phone || "",
      maxBookLimit: Number(r.maxBookLimit || (category === "Müəllim" ? 10 : 5)),
    };

    setAuthTokens("reader", data.token, data.csrfToken || null);
    saveReaderSession(session);

    return { success: true, reader: session };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "E-poçt və ya şifrə yanlışdır.",
    };
  }
}

export async function readerLogout(): Promise<void> {
  await apiRequest("/auth/reader/logout", {
    method: "POST",
    portal: "reader",
  }).catch(() => null);
  clearReaderSession();
}

export async function readerRegister(input: {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  department: string;
  category: "Tələbə" | "Müəllim";
  password: string;
  confirmPassword?: string;
}): Promise<{ success: boolean; error?: string; ticketNumber?: string }> {
  try {
    const res = await apiRequest<{
      id: string;
      ticketNumber: string;
      status: string;
    }>("/auth/register", {
      method: "POST",
      portal: "reader",
      body: {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim().toLowerCase(),
        department: input.department.trim(),
        category: input.category,
        password: input.password,
        confirmPassword: input.confirmPassword ?? input.password,
      },
    });

    return {
      success: true,
      ticketNumber: res.ticketNumber,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Qeydiyyat zamanı xəta baş verdi.",
    };
  }
}
