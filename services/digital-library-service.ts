/**
 * Peşə Kitabxanası - Rəqəmsal Kitabxana Servisi (Local PHP File Storage + MySQL)
 */

import {
  API_BASE_URL,
  apiFetchBlob,
  apiRequest,
  apiUploadWithProgress,
  PortalScope,
} from "./api-client";

export interface DigitalResource {
  id: string;
  title: string;
  author: string;
  category: string;
  format: "PDF" | "EPUB" | "DOCX" | "DOC" | "PPTX" | "XLSX" | string;
  fileFormat: string;
  fileSize: string;
  fileUrl: string;
  fileName: string;
  originalFileName: string;
  storagePath: string;
  isExternal?: boolean;
  description?: string;
  uploadDate: string;
  createdAt: string;
  downloadsCount: number;
  downloadCount: number;
}

export async function getDigitalResources(portal: PortalScope = "admin"): Promise<DigitalResource[]> {
  return apiRequest<DigitalResource[]>("/digital-resources", { portal });
}

export async function createDigitalResourceWithFile(
  input: {
    title: string;
    author: string;
    category: string;
    format?: string;
    fileFormat?: string;
    fileSize?: string;
    fileUrl?: string;
    fileName?: string;
    originalFileName?: string;
    description?: string;
  },
  file?: File | null,
  onProgress?: (percentage: number) => void
): Promise<DigitalResource> {
  if (file) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", input.title.trim());
    formData.append("author", input.author.trim());
    formData.append("category", input.category.trim());
    if (input.format || input.fileFormat) {
      formData.append("format", input.format || input.fileFormat || "PDF");
      formData.append("fileFormat", input.fileFormat || input.format || "PDF");
    }
    if (input.fileSize) formData.append("fileSize", input.fileSize);
    if (input.description) formData.append("description", input.description.trim());

    return apiUploadWithProgress<DigitalResource>(
      "/digital-resources",
      formData,
      onProgress,
      "POST",
      "admin"
    );
  }

  return apiRequest<DigitalResource>("/digital-resources", {
    method: "POST",
    body: input,
    emitUpdate: true,
  });
}

export async function createDigitalResource(input: {
  title: string;
  author: string;
  category: string;
  format?: string;
  fileFormat?: string;
  fileSize?: string;
  fileUrl?: string;
  fileName?: string;
  originalFileName?: string;
  storagePath?: string;
  description?: string;
}): Promise<DigitalResource> {
  return createDigitalResourceWithFile(input, null);
}

export async function updateDigitalResource(
  id: string,
  input: Partial<Omit<DigitalResource, "id">>,
  file?: File | null,
  onProgress?: (percentage: number) => void
): Promise<DigitalResource> {
  if (file) {
    const formData = new FormData();
    formData.append("file", file);
    if (input.title) formData.append("title", input.title.trim());
    if (input.author) formData.append("author", input.author.trim());
    if (input.category) formData.append("category", input.category.trim());
    if (input.format || input.fileFormat) {
      formData.append("format", input.format || input.fileFormat || "PDF");
      formData.append("fileFormat", input.fileFormat || input.format || "PDF");
    }
    if (input.fileSize) formData.append("fileSize", input.fileSize);
    if (input.description !== undefined) formData.append("description", input.description || "");

    return apiUploadWithProgress<DigitalResource>(
      `/digital-resources/${encodeURIComponent(id)}`,
      formData,
      onProgress,
      "POST",
      "admin"
    );
  }

  return apiRequest<DigitalResource>(`/digital-resources/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: input,
    emitUpdate: true,
  });
}

export async function deleteDigitalResource(id: string): Promise<void> {
  await apiRequest(`/digital-resources/${encodeURIComponent(id)}`, {
    method: "DELETE",
    emitUpdate: true,
  });
}

export async function incrementDownload(id: string, portal: PortalScope = "admin"): Promise<void> {
  await apiRequest(`/digital-resources/${encodeURIComponent(id)}/download?countOnly=1`, {
    method: "POST",
    portal,
  }).catch(() => null);
}

export async function fetchPreviewBlobUrl(
  res: DigitalResource,
  portal: PortalScope = "admin"
): Promise<string> {
  if (res.isExternal && res.fileUrl) {
    return res.fileUrl;
  }
  const blob = await apiFetchBlob(
    `/digital-resources/${encodeURIComponent(res.id)}/download?inline=1`,
    portal
  );
  return window.URL.createObjectURL(blob);
}

export async function downloadDigitalResource(
  res: DigitalResource,
  portal: PortalScope = "admin"
): Promise<void> {
  let downloadName = res.originalFileName?.trim() || res.fileName?.trim() || "";
  if (!downloadName) {
    const formatStr = res.fileFormat || res.format;
    const ext = formatStr ? `.${formatStr.toLowerCase().replace(/^\./, "")}` : ".pdf";
    const cleanTitle = res.title.replace(/[^a-zA-Z0-9_\u0400-\u04FF\u0100-\u017F-]/g, "_");
    downloadName = `${cleanTitle}${ext}`;
  }

  if (res.isExternal && res.fileUrl) {
    await incrementDownload(res.id, portal);
    const link = document.createElement("a");
    link.href = res.fileUrl;
    link.download = downloadName;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  const downloadEndpoint = `${API_BASE_URL}/digital-resources/${encodeURIComponent(res.id)}/download`;
  const blob = await apiFetchBlob(downloadEndpoint, portal);
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = downloadName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(blobUrl);
}
