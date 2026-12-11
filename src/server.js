import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, sequelize } from './config/database.js';
import './models/index.js'; // pastikan semua model & relasi terdaftar

async function start() {
  try {
    await connectDatabase();
    console.log('[DB] Koneksi MySQL berhasil');
  } catch (error) {
    console.error('[DB] Gagal terhubung ke MySQL:', error.message);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`[SERVER] Berjalan di http://localhost:${env.port}/api/v1 (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`\n[SERVER] ${signal} diterima, mematikan server...`);
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

start();
