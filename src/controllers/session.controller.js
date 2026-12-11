import * as sessionService from '../services/session.service.js';
import { logSecurityEvent, SECURITY_EVENTS } from '../services/security.service.js';
import { clearRefreshCookie, REFRESH_COOKIE_NAME, setRefreshCookie } from '../utils/cookie.js';
import { getRequestContext } from '../utils/request-context.js';
import { sendSuccess } from '../utils/response.js';
import { sessionPayload } from './auth.controller.js';
import { AppError } from '../utils/app-error.js';

export async function refresh(req, res) {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];

  let session;
  try {
    session = await sessionService.rotateSession(rawToken);
  } catch (error) {
    // Refresh token tidak valid -> hapus cookie-nya supaya client tidak mengulang terus
    if (error instanceof AppError && error.statusCode === 401) clearRefreshCookie(res);
    throw error;
  }

  setRefreshCookie(res, session.refreshToken);
  await logSecurityEvent({
    eventType: SECURITY_EVENTS.TOKEN_REFRESH,
    userId: session.user.id,
    ctx: getRequestContext(req),
  });
  return sendSuccess(res, { message: 'Token berhasil diperbarui', data: sessionPayload(session) });
}

export async function logout(req, res) {
  const userId = await sessionService.revokeSession(req.cookies?.[REFRESH_COOKIE_NAME]);
  clearRefreshCookie(res);

  if (userId) {
    await logSecurityEvent({ eventType: SECURITY_EVENTS.LOGOUT, userId, ctx: getRequestContext(req) });
  }
  return sendSuccess(res, { message: 'Logout berhasil' });
}

export async function logoutAll(req, res) {
  await sessionService.revokeAllSessions(req.user.id);
  clearRefreshCookie(res);
  await logSecurityEvent({
    eventType: SECURITY_EVENTS.LOGOUT,
    userId: req.user.id,
    identifier: 'all-devices',
    ctx: getRequestContext(req),
  });
  return sendSuccess(res, { message: 'Logout dari semua perangkat berhasil' });
}
