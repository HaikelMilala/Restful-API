import * as authService from '../services/auth.service.js';
import { setRefreshCookie } from '../utils/cookie.js';
import { getRequestContext } from '../utils/request-context.js';
import { sendSuccess } from '../utils/response.js';
import { env } from '../config/env.js';

/** Bentuk response sesi yang sama untuk login & refresh. Refresh token TIDAK ada di body (hanya cookie). */
export function sessionPayload(session) {
  return {
    user: session.user,
    access_token: session.accessToken,
    token_type: 'Bearer',
    expires_in: env.jwt.accessExpiresIn,
  };
}

export async function register(req, res) {
  const user = await authService.register(req.validated.body, getRequestContext(req));
  return sendSuccess(res, { statusCode: 201, message: 'Registrasi berhasil', data: user });
}

export async function login(req, res) {
  const session = await authService.login(req.validated.body, getRequestContext(req));
  setRefreshCookie(res, session.refreshToken);
  return sendSuccess(res, { message: 'Login berhasil', data: sessionPayload(session) });
}
