import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { createSession } from './session.service.js';
import {
  assertLoginAllowed,
  logSecurityEvent,
  recordFailedLogin,
  SECURITY_EVENTS,
} from './security.service.js';

// Hash palsu untuk menyamakan waktu respons saat email tidak ditemukan (anti user enumeration lewat timing).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-untuk-timing', env.bcryptRounds);

export async function register({ name, email, password }, ctx) {
  const existing = await User.findOne({ where: { email } });
  if (existing) throw AppError.conflict('Email sudah terdaftar');

  const hash = await bcrypt.hash(password, env.bcryptRounds);

  // SECURITY: role SELALU 'customer' di sini, tidak pernah dari input user.
  const user = await User.create({ name, email, password: hash, role: 'customer' });

  await logSecurityEvent({ eventType: SECURITY_EVENTS.REGISTER, userId: user.id, identifier: email, ctx });
  return user;
}

export async function login({ email, password }, ctx) {
  // 1) Cek dulu apakah email/IP ini sedang diblokir sementara (brute force)
  await assertLoginAllowed({ identifier: email, ctx });

  // 2) unscoped() supaya kolom password ikut terambil (default scope menyembunyikannya)
  const user = await User.unscoped().findOne({ where: { email } });

  // 3) Selalu jalankan bcrypt.compare, walau user tidak ada -> waktu respons relatif sama
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatches) {
    await recordFailedLogin({ identifier: email, userId: user?.id ?? null, ctx });
    // SECURITY: pesan sama persis untuk "email salah" dan "password salah"
    throw AppError.unauthorized('Email atau password salah');
  }

  await logSecurityEvent({
    eventType: SECURITY_EVENTS.LOGIN_SUCCESS,
    userId: user.id,
    identifier: email,
    ctx,
  });

  return createSession(user);
}
