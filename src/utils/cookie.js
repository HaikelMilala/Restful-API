import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'refresh_token';

/**
 * httpOnly  -> JavaScript di browser tidak bisa membaca cookie (melindungi dari XSS mencuri token)
 * secure    -> hanya dikirim lewat HTTPS (aktif di production)
 * sameSite  -> cookie tidak ikut terkirim dari situs lain (melindungi dari CSRF)
 * path      -> cookie hanya dikirim ke /api/v1/auth, bukan ke semua endpoint
 */
const baseOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict',
  path: '/api/v1/auth',
});

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...baseOptions(),
    maxAge: env.jwt.refreshExpiresDays * 86_400_000,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions());
}
