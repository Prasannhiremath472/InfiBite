import type { AuthUser } from "@/types/api";
import { get, hasAccessToken, patch, post, refreshAccessToken, setAccessToken } from "./apiClient";

interface Session {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const { data } = await post<Session>("/auth/login", { email, password }, { auth: false });
  setAccessToken(data.accessToken);
  return data.user;
}

export async function acceptInvite(token: string, password: string, name?: string): Promise<AuthUser> {
  const { data } = await post<Session>("/auth/accept-invite", { token, password, name }, { auth: false });
  setAccessToken(data.accessToken);
  return data.user;
}

/** Restore a session from the httpOnly refresh cookie (used on page load). */
export async function restoreSession(): Promise<AuthUser | null> {
  // A token already in memory (e.g. just logged in) needs no refresh round trip.
  if (!hasAccessToken() && !(await refreshAccessToken())) return null;
  try {
    return (await get<AuthUser>("/auth/me")).data;
  } catch {
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await post("/auth/logout", undefined, { auth: false });
  } finally {
    setAccessToken(null);
  }
}

export const updateProfile = (changes: { name?: string; avatar?: string; preferences?: AuthUser["preferences"] }) =>
  patch<AuthUser>("/auth/me", changes).then((r) => r.data);
