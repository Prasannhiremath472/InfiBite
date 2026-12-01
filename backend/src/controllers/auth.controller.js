import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { created, noContent, ok } from '../utils/response.js';
import * as authService from '../services/auth.service.js';

const COOKIE_NAME = 'hospitalia_rt';
// Only sent to the auth endpoints, never with ordinary API calls.
const COOKIE_PATH = '/api/v1/auth';

function setRefreshCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookie.secure || env.cookie.sameSite === 'none',
    sameSite: env.cookie.sameSite,
    domain: env.cookie.domain,
    path: COOKIE_PATH,
    maxAge: env.auth.refreshTtlDays * 24 * 60 * 60 * 1000,
  });
}

const clearRefreshCookie = (res) =>
  res.clearCookie(COOKIE_NAME, { path: COOKIE_PATH, domain: env.cookie.domain });

/** Refresh token travels only in the httpOnly cookie; the body gets the short-lived access token. */
function sendSession(res, { refreshToken, ...session }, message) {
  setRefreshCookie(res, refreshToken);
  return ok(res, session, message);
}

export const login = asyncHandler(async (req, res) => {
  sendSession(res, await authService.login(req.body, req.ip), 'Signed in');
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    sendSession(res, await authService.refresh(req.cookies?.[COOKIE_NAME]), 'Session refreshed');
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[COOKIE_NAME]);
  clearRefreshCookie(res);
  noContent(res);
});

export const acceptInvite = asyncHandler(async (req, res) => {
  const session = await authService.acceptInvite(req.body, req.ip);
  setRefreshCookie(res, session.refreshToken);
  const { refreshToken, ...rest } = session; // eslint-disable-line no-unused-vars
  created(res, rest, 'Account activated');
});

export const me = asyncHandler(async (req, res) => ok(res, await authService.getProfile(req.user)));

export const updateMe = asyncHandler(async (req, res) =>
  ok(res, await authService.updateProfile(req.user, req.body), 'Profile updated'));

export const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user, req.body, req.ip);
  clearRefreshCookie(res);
  ok(res, null, 'Password changed. Please sign in again.');
});
