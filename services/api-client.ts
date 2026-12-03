"use client";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost/libra-ai/backend/public/api/v1"
).replace(/\/+$/, "");

export type PortalScope = "admin" | "reader";

const TOKEN_KEYS: Record<PortalScope, string> = {
  admin: "libra_staff_auth_token",
  reader: "libra_reader_auth_token",
};

const CSRF_KEYS: Record<PortalScope, string> = {
  admin: "libra_staff_csrf_token",
  reader: "libra_reader_csrf_token",
};

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;

  constructor(message: string, status: number = 400, errors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function getAuthToken(portal: PortalScope = "admin"): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(TOKEN_KEYS[portal]);
  } catch {
    return null;
  }
}

export function setAuthTokens(
  portal: PortalScope,
  token: string | null,
  csrfToken: string | null = null
): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_KEYS[portal], token);
    } else {
      window.sessionStorage.removeItem(TOKEN_KEYS[portal]);
    }
    if (csrfToken) {
      window.sessionStorage.setItem(CSRF_KEYS[portal], csrfToken);
    } else if (!token) {
      window.sessionStorage.removeItem(CSRF_KEYS[portal]);
    }
  } catch {
    // ignore storage restriction errors
  }
}

export function getCsrfToken(portal: PortalScope = "admin"): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(CSRF_KEYS[portal]);
  } catch {
    return null;
  }
}

export function emitDataUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("libra-data-updated"));
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  portal?: PortalScope;
  timeoutMs?: number;
  emitUpdate?: boolean;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    portal = "admin",
    timeoutMs = 15000,
    emitUpdate = false,
  } = options;

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Portal": portal,
  };

  const token = getAuthToken(portal) || getAuthToken(portal === "admin" ? "reader" : "admin");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const csrf = getCsrfToken(portal);
  if (csrf && method !== "GET") {
    headers["X-CSRF-Token"] = csrf;
  }

  let fetchBody: BodyInit | undefined;
  if (body instanceof FormData) {
    fetchBody = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify(body);
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: fetchBody,
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      if (!response.ok) {
        throw new ApiError("Serverdən gözlənilməz cavab alındı.", response.status);
      }
      return (await response.text()) as unknown as T;
    }

    const payload = (await response.json()) as ApiResponse<T>;

    if (!response.ok || payload.success === false) {
      throw new ApiError(
        payload.message || "Əməliyyat zamanı xəta baş verdi.",
        response.status,
        payload.errors
      );
    }

    if (emitUpdate) {
      emitDataUpdated();
    }

    return payload.data;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err?.name === "AbortError") {
      throw new ApiError("Sorğunun gözləmə müddəti bitdi. Zəhmət olmasa yenidən yoxlayın.", 408);
    }
    throw new ApiError(
      "PHP backend serveri ilə əlaqə qurula bilmədi. Serverin işlədiyini yoxlayın.",
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function apiUploadWithProgress<T = any>(
  endpoint: string,
  formData: FormData,
  onProgress?: (percentage: number) => void,
  method: "POST" | "PUT" = "POST",
  portal: PortalScope = "admin"
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.withCredentials = true;
    xhr.timeout = 120000;

    const token = getAuthToken(portal);
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }
    const csrf = getCsrfToken(portal);
    if (csrf) {
      xhr.setRequestHeader("X-CSRF-Token", csrf);
    }
    xhr.setRequestHeader("X-Portal", portal);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as ApiResponse<T>;
        if (xhr.status >= 200 && xhr.status < 300 && parsed.success !== false) {
          emitDataUpdated();
          resolve(parsed.data);
        } else {
          reject(new ApiError(parsed.message || "Fayl yüklənə bilmədi.", xhr.status, parsed.errors));
        }
      } catch {
        reject(new ApiError("Serverdən düzgün cavab alınmadı.", xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError("Fayl yüklənərkən şəbəkə xətası baş verdi.", 0));
    };

    xhr.ontimeout = () => {
      reject(new ApiError("Fayl yükləmə müddəti bitdi.", 408));
    };

    xhr.send(formData);
  });
}

export async function apiFetchBlob(
  urlOrEndpoint: string,
  portal: PortalScope = "admin"
): Promise<Blob> {
  const url = urlOrEndpoint.startsWith("http")
    ? urlOrEndpoint
    : `${API_BASE_URL}${urlOrEndpoint.startsWith("/") ? urlOrEndpoint : `/${urlOrEndpoint}`}`;

  const headers: Record<string, string> = {
    "X-Portal": portal,
  };
  const token = getAuthToken(portal) || getAuthToken(portal === "admin" ? "reader" : "admin");
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method: "GET",
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new ApiError("Fayl endirilərkən xəta baş verdi.", res.status);
  }
  return res.blob();
}
