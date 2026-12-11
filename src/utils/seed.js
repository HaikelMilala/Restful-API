/** Seeder: akun admin (dari .env) + kategori awal. Aman dijalankan berulang (idempotent). */
import bcrypt from 'bcrypt';
import { Category, User, sequelize } from '../models/index.js';
import { env } from '../config/env.js';

const { email, password, name } = env.admin;

try {
  if (!email || !password) {
    throw new Error('Isi ADMIN_EMAIL dan ADMIN_PASSWORD di file .env dulu.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD minimal 8 karakter.');
  }

  const [admin, created] = await User.unscoped().findOrCreate({
    where: { email: email.toLowerCase() },
    defaults: {
      name,
      password: await bcrypt.hash(password, env.bcryptRounds),
      role: 'admin',
    },
  });
  console.log(created ? `[SEED] Admin dibuat: ${admin.email}` : `[SEED] Admin sudah ada: ${admin.email}`);

  for (const categoryName of ['Motor', 'Mobil']) {
    const [, categoryCreated] = await Category.findOrCreate({ where: { name: categoryName } });
    if (categoryCreated) console.log(`[SEED] Kategori dibuat: ${categoryName}`);
  }
} catch (error) {
  console.error('[SEED] Gagal:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
