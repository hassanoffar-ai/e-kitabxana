"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Database,
  RefreshCw,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Server,
  Clock,
} from "lucide-react";
import {
  getSystemSyncHealth,
  triggerManualSync,
  SyncSystemHealth,
} from "@/services/sync-service";
import {
  collectLegacyBrowserData,
  downloadSnapshotAsJson,
  exportServerDatabaseJson,
  importDataToMysql,
  clearLegacyBrowserKeys,
  MigrationReport,
  LegacyBrowserSnapshot,
} from "@/services/migration-service";

interface MigrationSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
}

export function MigrationSyncModal({
  isOpen,
  onClose,
  isAdmin,
}: MigrationSyncModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [health, setHealth] = useState<SyncSystemHealth | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [legacyData, setLegacyData] = useState<LegacyBrowserSnapshot | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [report, setReport] = useState<MigrationReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadHealth = async () => {
    setIsLoadingHealth(true);
    try {
      const h = await getSystemSyncHealth();
      setHealth(h);
    } finally {
      setIsLoadingHealth(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadHealth();
      setLegacyData(collectLegacyBrowserData());
      setReport(null);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const legacyTotal = legacyData
    ? legacyData.books.length +
      legacyData.copies.length +
      legacyData.readers.length +
      legacyData.loans.length +
      legacyData.reservations.length +
      legacyData.digitalResources.length
    : 0;

  const handleManualSync = async () => {
    setIsSyncing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await triggerManualSync();
      await loadHealth();
      setSuccessMsg(
        `Server sinxronizasiyası təsdiqləndi (${res.syncedCount} əməliyyat).`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "Sinxronizasiya zamanı xəta baş verdi.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleMigrateBrowserData = async () => {
    if (!legacyData) return;
    setIsMigrating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await importDataToMysql(legacyData);
      setReport(res);
      setSuccessMsg("Brauzer məlumatları uğurla MySQL bazasına köçürüldü!");
      await loadHealth();
    } catch (err: any) {
      setErrorMsg(err?.message || "Miqrasiya zamanı xəta baş verdi.");
    } finally {
      setIsMigrating(false);
    }
  };

  const handleJsonFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsMigrating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importDataToMysql(parsed);
      setReport(res);
      setSuccessMsg(`"${file.name}" faylından məlumatlar MySQL bazasına idxal edildi.`);
      await loadHealth();
    } catch (err: any) {
      setErrorMsg(err?.message || "JSON faylı oxuna və ya idxal edilə bilmədi.");
    } finally {
      setIsMigrating(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExportMysqlBackup = async () => {
    setErrorMsg(null);
    try {
      const snap = await exportServerDatabaseJson();
      downloadSnapshotAsJson(snap, `libra_ai_mysql_backup_${new Date().toISOString().split("T")[0]}.json`);
      setSuccessMsg("MySQL bazasının JSON ehtiyat nüsxəsi yükləndi.");
    } catch (err: any) {
      setErrorMsg(err?.message || "İxrac zamanı xəta baş verdi.");
    }
  };

  const handleClearLegacyBrowser = () => {
    if (
      confirm(
        "MySQL bazasına miqrasiyanın uğurla tamamlandığını təsdiqləyirsinizsə, köhnə brauzer LocalStorage açarları silinəcək. Davam edilsin?"
      )
    ) {
      clearLegacyBrowserKeys();
      setLegacyData(collectLegacyBrowserData());
      setSuccessMsg("Köhnə LocalStorage məlumatları təmizləndi.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div
        className="fixed inset-0 bg-[#24123F]/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-[#FFFFFF] border border-[#E9E1F1] shadow-2xl overflow-hidden z-10 my-8 max-h-[90vh] flex flex-col animate-soft-scale">
        <div className="px-6 py-4 bg-[#24123F] text-[#FFFFFF] flex items-center justify-between flex-shrink-0 border-b border-[#38205C]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#59358C] border border-[#A88BD7]/40 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                E-KİTABXANA • Server və Verilənlər Bazası
              </h3>
              <p className="text-xs text-[#D8C9EF]">
                Canlı verilənlər bazası bağlantısı və məlumat ehtiyat nüsxəsi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#D8C9EF] hover:text-[#FFFFFF] hover:bg-[#38205C]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Server Health Section */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <Server className="w-4 h-4 text-indigo-600" />
                <span>Server və Verilənlər Bazası Vəziyyəti</span>
              </div>
              <button
                onClick={handleManualSync}
                disabled={isSyncing || isLoadingHealth}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#59358C] hover:bg-[#38205C] text-[#FFFFFF] font-bold disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? "Yoxlanılır..." : "Sinxronizasiya Et"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-400 block">MySQL Bağlantısı</span>
                <span
                  className={`font-bold text-xs ${
                    health?.dbConnected ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {isLoadingHealth
                    ? "Yoxlanılır..."
                    : health?.dbConnected
                    ? "Aktiv (Bağlıdır)"
                    : "Bağlantı yoxdur"}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-400 block">Son Sinxronizasiya</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {health?.lastSyncTime || "—"}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-400 block">Gözləyən Əməliyyat</span>
                <span className="font-bold text-slate-800">{health?.pendingCount ?? 0}</span>
              </div>
            </div>

            {health && health.logs.length > 0 && (
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg bg-white divide-y divide-slate-100">
                {health.logs.slice(0, 8).map((log) => (
                  <div key={log.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800">{log.actionType}: </span>
                      <span className="text-slate-600 truncate">{log.entityTitle}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin-only Migration Section */}
          {isAdmin && (
            <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Məlumat Miqrasiyası (LocalStorage / JSON → MySQL)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Köhnə brauzer yaddaşında və ya JSON faylında olan kitab, oxucu və dövriyyə qeydlərini tranzaksiya ilə MySQL-ə köçürün.
                  </p>
                </div>
              </div>

              {legacyData && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.books.length}</div>
                    <div className="text-[10px] text-slate-500">Kitab</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.copies.length}</div>
                    <div className="text-[10px] text-slate-500">Nüsxə</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.readers.length}</div>
                    <div className="text-[10px] text-slate-500">Oxucu</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.loans.length}</div>
                    <div className="text-[10px] text-slate-500">İstiqraz</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.reservations.length}</div>
                    <div className="text-[10px] text-slate-500">Rezerv</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-indigo-100">
                    <div className="font-extrabold text-slate-900">{legacyData.digitalResources.length}</div>
                    <div className="text-[10px] text-slate-500">E-Resurs</div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {legacyTotal > 0 && (
                  <>
                    <button
                      onClick={() => legacyData && downloadSnapshotAsJson(legacyData)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Brauzer Məlumatını İxrac Et</span>
                    </button>

                    <button
                      onClick={handleMigrateBrowserData}
                      disabled={isMigrating}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isMigrating ? "Köçürülür..." : "MySQL-ə Miqrasiya Et"}</span>
                    </button>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonFileImport}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isMigrating}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-50 text-indigo-700 font-semibold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>JSON Fayldan İdxal Et</span>
                </button>

                <button
                  onClick={handleExportMysqlBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>MySQL Ehtiyat Nüsxəsi (JSON)</span>
                </button>

                {legacyTotal > 0 && report && (
                  <button
                    onClick={handleClearLegacyBrowser}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-semibold ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Brauzer Keşini Təmizlə</span>
                  </button>
                )}
              </div>

              {report && (
                <div className="p-3 rounded-lg bg-white border border-emerald-200 space-y-1.5">
                  <div className="font-bold text-emerald-800">Miqrasiya Hesabatı:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] text-slate-700">
                    <span>Kitablar: +{report.books.inserted} (ötürülən: {report.books.skipped})</span>
                    <span>Nüsxələr: +{report.copies.inserted} (ötürülən: {report.copies.skipped})</span>
                    <span>Oxucular: +{report.readers.inserted} (ötürülən: {report.readers.skipped})</span>
                    <span>İstiqrazlar: +{report.loans.inserted} (ötürülən: {report.loans.skipped})</span>
                    <span>Rezervlər: +{report.reservations.inserted} (ötürülən: {report.reservations.skipped})</span>
                    <span>E-Resurs: +{report.digitalResources.inserted} (ötürülən: {report.digitalResources.skipped})</span>
                  </div>
                  {report.warnings.length > 0 && (
                    <div className="text-[11px] text-amber-700 pt-1 border-t border-slate-100">
                      Xəbərdarlıqlar: {report.warnings.slice(0, 3).join(" | ")}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl"
          >
            Bağla
          </button>
        </div>
      </div>
    </div>
  );
}
