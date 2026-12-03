"use client";

import { API_BASE_URL, apiFetchBlob, apiRequest } from "./api-client";

export interface ServerReportData {
  period: { startDate: string; endDate: string };
  summary: {
    totalCopies: number;
    inLibrary: number;
    inUse: number;
    overdue: number;
    newlyAddedCopies: number;
    teacherReaders: number;
    studentReaders: number;
    activeReaders: number;
    eResources: number;
  };
  circulation: Array<{
    id: string;
    inventoryNumber: string;
    title: string;
    author: string;
    readerName: string;
    readerTicket: string;
    issueDate: string;
    dueDate: string;
    returnDate?: string | null;
    status: string;
  }>;
  categories: Array<{
    category: string;
    titlesCount: number;
    copiesCount: number;
    availableCount: number;
  }>;
}

export async function getServerReport(startDate?: string, endDate?: string): Promise<ServerReportData> {
  const qs = new URLSearchParams();
  if (startDate) qs.set("startDate", startDate);
  if (endDate) qs.set("endDate", endDate);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<ServerReportData>(`/reports${suffix}`);
}

export async function downloadReportCsv(startDate?: string, endDate?: string): Promise<void> {
  const qs = new URLSearchParams();
  if (startDate) qs.set("startDate", startDate);
  if (endDate) qs.set("endDate", endDate);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  const blob = await apiFetchBlob(`${API_BASE_URL}/reports/export${suffix}`, "admin");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Kitabxana_Hesabati_${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
