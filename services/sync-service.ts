/**
 * Peşə Kitabxanası - Real Sinxronizasiya və Server Bağlantı Xidməti
 */

import { apiRequest, emitDataUpdated } from "./api-client";

export type SyncStatus = "Uğurlu" | "Gözləyir" | "Xəta";

export interface SyncAuditLog {
  id: string;
  actionType: string;
  entityTitle: string;
  timestamp: string;
  status: SyncStatus;
}

export interface SyncSystemHealth {
  isOnline: boolean;
  dbConnected: boolean;
  lastSyncTime: string;
  pendingCount: number;
  logs: SyncAuditLog[];
}

export async function checkBackendHealth(): Promise<{
  online: boolean;
  database: string;
  serverTimeBaku?: string;
}> {
  try {
    const data = await apiRequest<{
      status: string;
      database: string;
      serverTimeBaku?: string;
    }>("/health", { timeoutMs: 5000 });
    return {
      online: data.status === "ok",
      database: data.database,
      serverTimeBaku: data.serverTimeBaku,
    };
  } catch {
    return {
      online: false,
      database: "disconnected",
    };
  }
}

export async function getSystemSyncHealth(): Promise<SyncSystemHealth> {
  try {
    return await apiRequest<SyncSystemHealth>("/sync/status", { timeoutMs: 6000 });
  } catch {
    return {
      isOnline: false,
      dbConnected: false,
      lastSyncTime: "Bağlantı yoxdur",
      pendingCount: 0,
      logs: [],
    };
  }
}

export async function triggerManualSync(): Promise<{
  success: boolean;
  syncedCount: number;
  lastSyncTime?: string;
}> {
  const result = await apiRequest<{
    success: boolean;
    syncedCount: number;
    lastSyncTime?: string;
  }>("/sync", {
    method: "POST",
    body: {},
  });
  emitDataUpdated();
  return result;
}
