import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { logSecurityEvent, SECURITY_EVENTS } from '../services/security.service.js';
import { getRequestContext } from '../utils/request-context.js';

// SECURITY: tanpa ini, penyerang yang membanjiri request bisa ikut membanjiri tabel security_logs
// (log amplification). Jadi per IP kita catat maksimal 1 kali per jendela waktu.
const lastLogged = new Map();
function shouldLog(key, windowMs) {
  const now = Date.now();
  const last = lastLogged.get(key);
  if (last && now - last < windowMs) return false;
  if (lastLogged.size > 10_000) lastLogged.clear();
  lastLogged.set(key, now);
  return true;
}

function buildLimiter({ windowMs, limit, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7', // header RateLimit-* standar
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (req, res) => {
      const ctx = getRequestContext(req);
      if (shouldLog(`${ctx.ip}|${message}`, windowMs)) {
        logSecurityEvent({
          eventType: SECURITY_EVENTS.RATE_LIMIT_EXCEEDED,
          identifier: `${req.method} ${req.path}`,
          ctx,
        });
      }
      res.status(429).json({ success: false, message, errors: [] });
    },
  });
}

const windowMs = env.security.rateLimitWindowMinutes * 60_000;

/** Batas umum untuk semua endpoint. */
export const globalLimiter = buildLimiter({
  windowMs,
  limit: env.security.rateLimitMax,
  message: 'Terlalu banyak request. Coba lagi beberapa saat lagi.',
});

/** Lebih ketat untuk login/register. Hanya request GAGAL (status >= 400) yang dihitung. */
export const authLimiter = buildLimiter({
  windowMs,
  limit: env.security.authRateLimitMax,
  message: 'Terlalu banyak percobaan autentikasi. Coba lagi nanti.',
  skipSuccessfulRequests: true,
});
