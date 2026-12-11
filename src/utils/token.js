import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign({ role: user.role }, env.jwt.accessSecret, {
    algorithm: 'HS256',
    subject: String(user.id),
    expiresIn: env.jwt.accessExpiresIn,
  });
}

/** SECURITY: algoritma di-pin ke HS256 supaya tidak bisa diakali dengan header alg lain (mis. "none"). */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret, { algorithms: ['HS256'] });
}

/** Refresh token = string acak (opaque), bukan JWT. 48 byte -> 96 karakter hex. */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

/** Yang disimpan di DB hanya hash SHA-256 -> kalau DB bocor, token asli tetap aman. */
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
