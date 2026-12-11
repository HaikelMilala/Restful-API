import { Op } from 'sequelize';
import { RefreshToken, User } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { generateRefreshToken, hashToken, signAccessToken } from '../utils/token.js';

const DAY_MS = 86_400_000;

/**
 * Buat sesi baru: access token (JWT, pendek) + refresh token (acak, panjang).
 * Refresh token mentah hanya dikirim ke client (cookie); di DB cuma hash-nya.
 */
export async function createSession(user) {
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.jwt.refreshExpiresDays * DAY_MS);

  // Bersih-bersih token kedaluwarsa milik user ini supaya tabel tidak menumpuk
  await RefreshToken.destroy({ where: { user_id: user.id, expires_at: { [Op.lt]: new Date() } } });

  await RefreshToken.create({
    user_id: user.id,
    token: hashToken(refreshToken),
    expires_at: expiresAt,
  });

  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
}

/**
 * Tukar refresh token lama dengan sepasang token baru (ROTATION).
 * Token lama langsung dihapus -> sekali pakai. Penghapusan dicek lewat jumlah baris yang terhapus,
 * jadi kalau dua request datang bersamaan dengan token yang sama, hanya satu yang menang.
 */
export async function rotateSession(rawToken) {
  if (!rawToken) throw AppError.unauthorized('Refresh token tidak ditemukan');

  const record = await RefreshToken.findOne({ where: { token: hashToken(rawToken) } });
  if (!record) throw AppError.unauthorized('Refresh token tidak valid');

  const deleted = await RefreshToken.destroy({ where: { id: record.id } });
  if (deleted === 0) throw AppError.unauthorized('Refresh token tidak valid');

  if (record.expires_at <= new Date()) {
    throw AppError.unauthorized('Refresh token sudah kedaluwarsa, silakan login ulang');
  }

  const user = await User.findByPk(record.user_id);
  if (!user) throw AppError.unauthorized('Akun tidak ditemukan');

  return createSession(user);
}

/** Logout satu perangkat: hapus refresh token ini saja. Idempotent (aman dipanggil berulang). */
export async function revokeSession(rawToken) {
  if (!rawToken) return null;
  const record = await RefreshToken.findOne({ where: { token: hashToken(rawToken) } });
  if (!record) return null;
  await record.destroy();
  return record.user_id;
}

/** Logout semua perangkat (dan dipakai saat ganti password / reset). */
export async function revokeAllSessions(userId) {
  return RefreshToken.destroy({ where: { user_id: userId } });
}
