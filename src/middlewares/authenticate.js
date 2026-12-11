import { User } from '../models/index.js';
import { AppError } from '../utils/app-error.js';
import { verifyAccessToken } from '../utils/token.js';

/** Wajib login: baca "Authorization: Bearer <access_token>", isi req.user. */
export async function authenticate(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw AppError.unauthorized('Access token tidak ditemukan');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    // Sengaja satu pesan untuk semua alasan (kedaluwarsa / dipalsukan / rusak)
    throw AppError.unauthorized('Access token tidak valid atau sudah kedaluwarsa');
  }

  // Ambil user dari DB (bukan percaya isi token) supaya user yang sudah dihapus
  // atau diubah role-nya langsung berlaku.
  const user = await User.findByPk(payload.sub);
  if (!user) throw AppError.unauthorized('Akun tidak ditemukan');

  req.user = user;
  next();
}
