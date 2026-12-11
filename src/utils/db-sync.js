/**
 * Sinkronisasi skema DB dari model Sequelize.
 *
 *   npm run db:sync   -> buat tabel yang BELUM ada (aman, tidak menyentuh tabel yang sudah ada)
 *   npm run db:reset  -> HAPUS semua tabel lalu buat ulang (hanya lokal, data hilang!)
 *
 * Kesepakatan kelompok: JANGAN pakai sync({ alter: true }). Kalau versi model tiap anggota beda,
 * alter bisa mengubah/merusak tabel. Kalau skema berubah: update model -> db:reset di DB lokal masing-masing.
 */
import { sequelize } from '../models/index.js';
import { env } from '../config/env.js';

const force = process.argv.includes('--force');

if (force && env.isProduction) {
  console.error('db:reset ditolak karena NODE_ENV=production.');
  process.exit(1);
}

try {
  await sequelize.sync({ force });
  console.log(force ? '[DB] Semua tabel dibuat ulang (data lama dihapus).' : '[DB] Sinkronisasi selesai.');
} catch (error) {
  console.error('[DB] Sinkronisasi gagal:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
