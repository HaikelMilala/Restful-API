import bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { buildMeta, getOffset, parseSort } from '../utils/pagination.js';
import { revokeAllSessions } from './session.service.js';
import { logSecurityEvent, SECURITY_EVENTS } from './security.service.js';

const SORT_FIELDS = ['id', 'name', 'email', 'role', 'created_at'];

async function assertEmailFree(email, exceptUserId) {
  const existing = await User.findOne({ where: { email } });
  if (existing && existing.id !== exceptUserId) throw AppError.conflict('Email sudah digunakan');
}

async function getUserOrFail(id) {
  const user = await User.findByPk(id);
  if (!user) throw AppError.notFound('User tidak ditemukan');
  return user;
}

// ===== Untuk user biasa (profil sendiri) =====

export async function updateProfile(user, { name, email }) {
  if (email) await assertEmailFree(email, user.id);
  await user.update({ ...(name && { name }), ...(email && { email }) });
  return user;
}

export async function changePassword(user, { current_password, new_password }, ctx) {
  const withPassword = await User.unscoped().findByPk(user.id);

  const matches = await bcrypt.compare(current_password, withPassword.password);
  if (!matches) throw AppError.unprocessable('Password saat ini salah', [
    { field: 'current_password', message: 'Password saat ini salah' },
  ]);

  if (current_password === new_password) {
    throw AppError.unprocessable('Password baru harus berbeda dari password lama', [
      { field: 'new_password', message: 'Password baru harus berbeda dari password lama' },
    ]);
  }

  await withPassword.update({ password: await bcrypt.hash(new_password, env.bcryptRounds) });

  // SECURITY: ganti password = semua sesi lama dicabut (kalau akun sempat dibobol, penyerang ikut keluar)
  await revokeAllSessions(user.id);
  await logSecurityEvent({ eventType: SECURITY_EVENTS.PASSWORD_CHANGED, userId: user.id, ctx });
}

// ===== Untuk admin =====

export async function listUsers({ page, limit, role, q, sort }) {
  const where = {};
  if (role) where.role = role;
  if (q) where[Op.or] = [{ name: { [Op.like]: `%${q}%` } }, { email: { [Op.like]: `%${q}%` } }];

  const { rows, count } = await User.findAndCountAll({
    where,
    order: parseSort(sort, SORT_FIELDS),
    limit,
    offset: getOffset(page, limit),
  });
  return { users: rows, meta: buildMeta({ page, limit, total: count }) };
}

export const getUser = getUserOrFail;

export async function createUser({ name, email, password, role }) {
  await assertEmailFree(email);
  const hash = await bcrypt.hash(password, env.bcryptRounds);
  return User.create({ name, email, password: hash, role });
}

export async function updateUser(actor, id, { name, email, password, role }) {
  const user = await getUserOrFail(id);

  if (role && user.id === actor.id && role !== user.role) {
    throw AppError.forbidden('Admin tidak boleh mengubah role dirinya sendiri');
  }
  if (email) await assertEmailFree(email, user.id);

  const changes = {
    ...(name && { name }),
    ...(email && { email }),
    ...(role && { role }),
  };
  if (password) changes.password = await bcrypt.hash(password, env.bcryptRounds);

  await User.unscoped().update(changes, { where: { id: user.id } });

  // Role atau password berubah -> paksa login ulang
  if (password || (role && role !== user.role)) await revokeAllSessions(user.id);

  return getUserOrFail(id);
}

export async function deleteUser(actor, id) {
  const user = await getUserOrFail(id);
  if (user.id === actor.id) throw AppError.forbidden('Admin tidak boleh menghapus akunnya sendiri');
  // Kalau user masih punya rental -> FK RESTRICT -> error handler membalas 409
  await user.destroy();
}
