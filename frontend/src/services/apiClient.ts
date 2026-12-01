import type { Pagination } from "@/types/api";

/** Base URL of the Hospitalia API, e.g. https://api.example.com/api/v1 (configure per environment). */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1").replace(/\/$/, "");

export class ApiRequestError extends Error {
  status: number;
  errorCode: string;
  details?: { field: string; message: string }[];

  constructor(status: number, errorCode: string, message: string, details?: { field: string; message: string }[]) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }
}

// The short-lived access token lives only in memory (never localStorage). The refresh token is an
// httpOnly cookie managed by the API, so a page reload silently restores the session.
let accessToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const hasAccessToken = () => accessToken !== null;

interface RequestOptions {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** Send the bearer token and retry once after a silent refresh on 401. Default true. */
  auth?: boolean;
  signal?: AbortSignal;
}

export interface ApiResult<T> {
  data: T;
  pagination?: Pagination;
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function send(method: string, path: string, opts: RequestOptions) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(buildUrl(path, opts.query), {
    method,
    headers,
    credentials: "include",
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
}

/** Exchange the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(buildUrl("/auth/refresh"), { method: "POST", credentials: "include" });
        if (!res.ok) {
          accessToken = null;
          return false;
        }
        const json = await res.json();
        accessToken = json.data.accessToken as string;
        return true;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

async function parseError(res: Response): Promise<ApiRequestError> {
  let body: { message?: string; errorCode?: string; errors?: { field: string; message: string }[] } = {};
  try {
    body = await res.json();
  } catch {
    /* non-JSON error body */
  }
  const fallback = res.status >= 500 ? "Something went wrong. Please try again." : "Request failed";
  return new ApiRequestError(res.status, body.errorCode ?? "REQUEST_FAILED", body.message ?? fallback, body.errors);
}

export async function request<T = unknown>(method: string, path: string, opts: RequestOptions = {}): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await send(method, path, opts);
    if (res.status === 401 && opts.auth !== false && (await refreshAccessToken())) {
      res = await send(method, path, opts);
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiRequestError(0, "NETWORK_ERROR", "Cannot reach the server. Check your connection and try again.");
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return { data: undefined as T };
  const json = await res.json();
  return { data: json.data as T, pagination: json.pagination };
}

export const get = <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, opts);
export const post = <T>(path: string, body?: unknown, opts?: RequestOptions) => request<T>("POST", path, { ...opts, body });
export const patch = <T>(path: string, body: unknown, opts?: RequestOptions) => request<T>("PATCH", path, { ...opts, body });
export const put = <T>(path: string, body: unknown, opts?: RequestOptions) => request<T>("PUT", path, { ...opts, body });
export const del = (path: string, opts?: RequestOptions) => request<void>("DELETE", path, opts);

/** Fetch every page of a paginated list endpoint. */
export async function getAllPages<T>(path: string, pageSize = 100, query: RequestOptions["query"] = {}): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; ; page += 1) {
    const { data, pagination } = await get<T[]>(path, { query: { ...query, page, limit: pageSize } });
    out.push(...data);
    if (!pagination || page >= pagination.totalPages) break;
  }
  return out;
}

/** Download a file endpoint (CSV exports) with the bearer token. */
export async function download(path: string, fallbackName: string) {
  const attempt = () => send("GET", path, {});
  let res = await attempt();
  if (res.status === 401 && (await refreshAccessToken())) res = await attempt();
  if (!res.ok) throw await parseError(res);
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
