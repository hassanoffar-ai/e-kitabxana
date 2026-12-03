"use client";

import { apiRequest, emitDataUpdated } from "./api-client";

export const LEGACY_STORAGE_KEYS = {
  books: "libra_ai_books_v1",
  copies: "libra_ai_copies_v1",
  readers: "libra_ai_readers_v1",
  loans: "libra_ai_loans_v1",
  reservations: "libra_ai_reservations_v1",
  digitalResources: "libra_ai_digital_resources_v1",
  syncLogs: "libra_ai_sync_logs_v1",
} as const;

export interface LegacyBrowserSnapshot {
  exportedAt: string;
  books: any[];
  copies: any[];
  readers: any[];
  loans: any[];
  reservations: any[];
  digitalResources: any[];
  syncLogs: any[];
}

export interface MigrationReport {
  books: { inserted: number; skipped: number };
  copies: { inserted: number; skipped: number };
  readers: { inserted: number; skipped: number };
  loans: { inserted: number; skipped: number };
  reservations: { inserted: number; skipped: number };
  digitalResources: { inserted: number; skipped: number };
  syncLogs: { inserted: number; skipped: number };
  warnings: string[];
}

function safeReadJsonArray(key: string): any[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function collectLegacyBrowserData(): LegacyBrowserSnapshot {
  return {
    exportedAt: new Date().toISOString(),
    books: safeReadJsonArray(LEGACY_STORAGE_KEYS.books),
    copies: safeReadJsonArray(LEGACY_STORAGE_KEYS.copies),
    readers: safeReadJsonArray(LEGACY_STORAGE_KEYS.readers),
    loans: safeReadJsonArray(LEGACY_STORAGE_KEYS.loans),
    reservations: safeReadJsonArray(LEGACY_STORAGE_KEYS.reservations),
    digitalResources: safeReadJsonArray(LEGACY_STORAGE_KEYS.digitalResources),
    syncLogs: safeReadJsonArray(LEGACY_STORAGE_KEYS.syncLogs),
  };
}

export function hasLegacyBrowserData(): boolean {
  const snap = collectLegacyBrowserData();
  return (
    snap.books.length > 0 ||
    snap.copies.length > 0 ||
    snap.readers.length > 0 ||
    snap.loans.length > 0 ||
    snap.reservations.length > 0 ||
    snap.digitalResources.length > 0
  );
}

export function downloadSnapshotAsJson(snapshot: LegacyBrowserSnapshot, filename?: string): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `libra_ai_backup_${new Date().toISOString().split("T")[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportServerDatabaseJson(): Promise<LegacyBrowserSnapshot> {
  return apiRequest<LegacyBrowserSnapshot>("/migration/export");
}

export async function importDataToMysql(payload: Partial<LegacyBrowserSnapshot>): Promise<MigrationReport> {
  const report = await apiRequest<MigrationReport>("/migration/import", {
    method: "POST",
    body: payload,
    timeoutMs: 60000,
  });
  emitDataUpdated();
  return report;
}

export function clearLegacyBrowserKeys(): void {
  if (typeof window === "undefined") return;
  for (const key of Object.values(LEGACY_STORAGE_KEYS)) {
    window.localStorage.removeItem(key);
  }
  window.localStorage.removeItem("libra_ai_last_sync_time");
  window.localStorage.removeItem("libra_admin_session");
  window.localStorage.removeItem("libra_reader_session");
  window.localStorage.removeItem("libra_ai_current_reader");
}
