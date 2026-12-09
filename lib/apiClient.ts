export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  code: string;
  message: string;
  data?: T;
  meta?: Record<string, unknown>;
  details?: unknown;
  timestamp: string;
}

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details?: unknown;
  public readonly fieldErrors: ApiFieldError[];

  constructor(options: {
    message: string;
    code: string;
    status: number;
    details?: unknown;
  }) {
    super(options.message);
    this.name = "ApiClientError";
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
    this.fieldErrors = Array.isArray(options.details)
      ? (options.details as ApiFieldError[])
      : [];
  }
}

export async function apiFetch<T>(
  url: string,
  init?: RequestInit
): Promise<{ data: T; message: string; meta?: Record<string, unknown> }> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
    credentials: "include",
  });

  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!res.ok || !json || !json.success) {
    throw new ApiClientError({
      message: json?.message || `Request failed (${res.status})`,
      code: json?.code || "REQUEST_FAILED",
      status: res.status,
      details: json?.details,
    });
  }

  return {
    data: json.data as T,
    message: json.message,
    meta: json.meta,
  };
}

export const swrFetcher = async <T,>(url: string): Promise<T> => {
  const res = await apiFetch<T>(url);
  return res.data;
};

