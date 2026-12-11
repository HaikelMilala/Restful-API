import { Op } from 'sequelize';
import { SecurityLog } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { buildMeta, getOffset } from '../utils/pagination.js';

export const SECURITY_EVENTS = Object.freeze({
  REGISTER: 'REGISTER',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILED: 'LOGIN_FAILED',
  LOGIN_BLOCKED: 'LOGIN_BLOCKED',
  BRUTE_FORCE_DETECTED: 'BRUTE_FORCE_DETECTED',
  LOGOUT: 'LOGOUT',
  TOKEN_REFRESH: 'TOKEN_REFRESH',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  FORBIDDEN_ACCESS: 'FORBIDDEN_ACCESS',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
});

const lockMs = () => env.security.loginLockMinutes * 60_000;

/**
 * Catat kejadian keamanan. TIDAK PERNAH melempar error: kegagalan menulis log
 * tidak boleh membuat request user ikut gagal.
 * SECURITY: jangan pernah mengirim password / token ke fungsi ini.
 */
export async function logSecurityEvent({ eventType, userId = null, identifier = null, ctx = {} }) {
  try {
    await SecurityLog.create({
      event_type: eventType,
      user_id: userId,
      identifier: identifier ? String(identifier).toLowerCase().slice(0, 255) : null,
      ip_address: ctx.ip ?? null,
      user_agent: ctx.userAgent ?? null,
    });
  } catch (error) {
    console.error('[SECURITY LOG] gagal menulis log:', error.message);
  }
}

async function countAndLast(where) {
  const count = await SecurityLog.count({ where });
  if (count === 0) return { count, last: null };
  const last = await SecurityLog.max('created_at', { where });
  return { count, last: new Date(last) };
}

/**
 * Hitung login gagal untuk satu email dalam jendela waktu.
 * Login sukses menyetel ulang hitungan (hanya kegagalan SETELAH login sukses terakhir yang dihitung).
 */
async function getEmailFailures(identifier, windowStart) {
  const lastSuccess = await SecurityLog.max('created_at', {
    where: {
      event_type: SECURITY_EVENTS.LOGIN_SUCCESS,
      identifier,
      created_at: { [Op.gt]: windowStart },
    },
  });
  const since = lastSuccess && new Date(lastSuccess) > windowStart ? new Date(lastSuccess) : windowStart;

  return countAndLast({
    event_type: SECURITY_EVENTS.LOGIN_FAILED,
    identifier,
    created_at: { [Op.gt]: since },
  });
}

function lockError(last) {
  const retryAfter = Math.max(1, Math.ceil((last.getTime() + lockMs() - Date.now()) / 1000));
  return AppError.tooManyRequests(
    'Terlalu banyak percobaan login gagal. Coba lagi nanti.',
    retryAfter,
  );
}

/**
 * Dipanggil SEBELUM memeriksa password. Melempar 429 kalau email atau IP sedang diblokir sementara.
 * SECURITY: pemeriksaan berdasarkan EMAIL YANG DIKETIK (bukan user di DB), jadi email terdaftar
 * dan tidak terdaftar diperlakukan sama -> penyerang tidak bisa menebak email mana yang ada.
 */
export async function assertLoginAllowed({ identifier, ctx }) {
  const windowStart = new Date(Date.now() - lockMs());

  const byEmail = await getEmailFailures(identifier, windowStart);
  if (byEmail.count >= env.security.maxFailedLogins) {
    await logSecurityEvent({ eventType: SECURITY_EVENTS.LOGIN_BLOCKED, identifier, ctx });
    throw lockError(byEmail.last);
  }

  if (ctx.ip) {
    const byIp = await countAndLast({
      event_type: SECURITY_EVENTS.LOGIN_FAILED,
      ip_address: ctx.ip,
      created_at: { [Op.gt]: windowStart },
    });
    if (byIp.count >= env.security.maxFailedLoginsPerIp) {
      await logSecurityEvent({ eventType: SECURITY_EVENTS.LOGIN_BLOCKED, identifier, ctx });
      throw lockError(byIp.last);
    }
  }
}

/** Catat login gagal, dan tandai BRUTE_FORCE_DETECTED saat ambang batas baru saja tercapai. */
export async function recordFailedLogin({ identifier, userId = null, ctx }) {
  await logSecurityEvent({ eventType: SECURITY_EVENTS.LOGIN_FAILED, userId, identifier, ctx });

  const windowStart = new Date(Date.now() - lockMs());
  const { count } = await getEmailFailures(identifier, windowStart);
  if (count === env.security.maxFailedLogins) {
    await logSecurityEvent({ eventType: SECURITY_EVENTS.BRUTE_FORCE_DETECTED, userId, identifier, ctx });
  }
}

export async function listSecurityLogs({ page, limit, event_type, user_id, ip_address, from, to }) {
  const where = {};
  if (event_type) where.event_type = event_type;
  if (user_id) where.user_id = user_id;
  if (ip_address) where.ip_address = ip_address;
  if (from || to) {
    where.created_at = {
      ...(from && { [Op.gte]: new Date(`${from}T00:00:00${env.db.timezone}`) }),
      ...(to && { [Op.lte]: new Date(`${to}T23:59:59${env.db.timezone}`) }),
    };
  }

  const { rows, count } = await SecurityLog.findAndCountAll({
    where,
    include: [{ association: 'user', attributes: ['id', 'name', 'email'] }],
    order: [['created_at', 'DESC'], ['id', 'DESC']],
    limit,
    offset: getOffset(page, limit),
  });

  return { logs: rows, meta: buildMeta({ page, limit, total: count }) };
}
