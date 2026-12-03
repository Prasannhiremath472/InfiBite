import { API_BASE_URL, ApiRequestError } from "@/services/apiClient";
import type { PlatformDb, SuperAdminUser } from "../types";

// Platform staff sign in separately from venue staff: their own short-lived token (kept in memory only)
// and their own httpOnly refresh cookie, scoped to /api/v1/platform/auth.
let accessToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

const url = (path: string, query?: Record<string, string>) => {
  const u = new URL(`${API_BASE_URL}/platform${path}`);
  Object.entries(query ?? {}).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.toString();
};

function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(url("/auth/refresh"), { method: "POST", credentials: "include" });
        if (!res.ok) {
          accessToken = null;
          return false;
        }
        accessToken = (await res.json()).data.accessToken as string;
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

async function send(method: string, path: string, body: unknown, auth: boolean, query?: Record<string, string>) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(url(path, query), { method, headers, credentials: "include", body: body !== undefined ? JSON.stringify(body) : undefined });
}

export async function platformRequest<T = unknown>(
  method: string, path: string, opts: { body?: unknown; auth?: boolean; query?: Record<string, string> } = {}
): Promise<T> {
  const auth = opts.auth !== false;
  let res: Response;
  try {
    res = await send(method, path, opts.body, auth, opts.query);
    if (res.status === 401 && auth && (await refreshSession())) res = await send(method, path, opts.body, auth, opts.query);
  } catch {
    throw new ApiRequestError(0, "NETWORK_ERROR", "Cannot reach the server. Check your connection and try again.");
  }
  if (!res.ok) {
    let body: { message?: string; errorCode?: string; errors?: { field: string; message: string }[] } = {};
    try {
      body = await res.json();
    } catch {
      /* non-JSON error */
    }
    throw new ApiRequestError(res.status, body.errorCode ?? "REQUEST_FAILED", body.message ?? "Request failed", body.errors);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()).data as T;
}

export async function platformLogin(email: string, password: string): Promise<SuperAdminUser> {
  const data = await platformRequest<{ accessToken: string; user: SuperAdminUser }>("POST", "/auth/login", { body: { email, password }, auth: false });
  accessToken = data.accessToken;
  return data.user;
}

export async function platformAcceptInvite(token: string, password: string): Promise<SuperAdminUser> {
  const data = await platformRequest<{ accessToken: string; user: SuperAdminUser }>("POST", "/auth/accept-invite", { body: { token, password }, auth: false });
  accessToken = data.accessToken;
  return data.user;
}

/** Restore a session from the refresh cookie (page load). */
export async function platformRestore(): Promise<SuperAdminUser | null> {
  if (!accessToken && !(await refreshSession())) return null;
  try {
    return await platformRequest<SuperAdminUser>("GET", "/auth/me");
  } catch {
    return null;
  }
}

export async function platformLogout(): Promise<void> {
  try {
    await platformRequest("POST", "/auth/logout", { auth: false });
  } finally {
    accessToken = null;
  }
}

export const loadPlatformDb = () => platformRequest<PlatformDb>("GET", "/bootstrap");
