import { env } from '../config/env.js';

const DAY_MS = 86_400_000;

const toUtcMs = (dateString) => Date.parse(`${dateString}T00:00:00Z`);

/** True kalau string berformat YYYY-MM-DD dan benar-benar tanggal valid (2026-02-31 ditolak). */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toUtcMs(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** Tanggal "hari ini" (YYYY-MM-DD) menurut APP_TIMEZONE, bukan zona waktu server. */
export function todayString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: env.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Selisih hari: diffDays('2026-12-10', '2026-12-12') = 2 */
export function diffDays(from, to) {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

/** Jumlah hari sewa, kedua ujung dihitung: 10 s/d 12 Des = 3 hari. */
export function inclusiveDays(start, end) {
  return diffDays(start, end) + 1;
}

/** Tambah (atau kurangi) hari ke string tanggal. */
export function addDays(dateString, days) {
  return new Date(toUtcMs(dateString) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Bulatkan ke 2 desimal (uang). */
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
