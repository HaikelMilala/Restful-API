import { AppError } from '../utils/app-error.js';

export function notFoundHandler(req, res, next) {
  next(AppError.notFound('Endpoint tidak ditemukan'));
}

/** Ubah berbagai jenis error jadi AppError. Return null kalau error-nya tidak kita kenal. */
function normalizeError(err) {
  if (err instanceof AppError) return err;

  // Error dari body-parser (express.json)
  if (err.type === 'entity.parse.failed') return AppError.badRequest('Body JSON tidak valid');
  if (err.type === 'entity.too.large') return new AppError('Body request terlalu besar', 413);
  if (err.status >= 400 && err.status < 500 && err.expose) {
    return new AppError('Permintaan tidak valid', err.status);
  }

  // Error dari Sequelize / MySQL
  switch (err.name) {
    case 'SequelizeUniqueConstraintError':
      return AppError.conflict(
        'Data duplikat',
        (err.errors ?? []).map((e) => ({ field: e.path, message: `${e.path} sudah digunakan` })),
      );
    case 'SequelizeForeignKeyConstraintError':
      return AppError.conflict('Data tidak dapat diproses karena berkaitan dengan data lain');
    case 'SequelizeValidationError':
      return AppError.unprocessable(
        'Validasi gagal',
        (err.errors ?? []).map((e) => ({ field: e.path, message: e.message })),
      );
    default:
      return null;
  }
}

/**
 * Error handler terpusat. Di Express 5, error dari fungsi async otomatis sampai ke sini,
 * jadi controller tidak perlu try/catch.
 * SECURITY: detail error asli (stack trace, pesan SQL) hanya di-log di server, TIDAK dikirim ke client.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const known = normalizeError(err);

  if (!known) {
    console.error('[UNHANDLED ERROR]', err);
    return res
      .status(500)
      .json({ success: false, message: 'Terjadi kesalahan pada server', errors: [] });
  }

  for (const [name, value] of Object.entries(known.headers ?? {})) {
    res.setHeader(name, value);
  }

  return res.status(known.statusCode).json({
    success: false,
    message: known.message,
    errors: known.errors ?? [],
  });
}
