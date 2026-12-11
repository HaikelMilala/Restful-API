import dotenv from 'dotenv';

// quiet: true -> matikan log "injecting env" dari dotenv v17+
dotenv.config({ quiet: true });

const required = ['DB_NAME', 'DB_USER', 'JWT_ACCESS_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(`Variabel .env wajib belum diisi: ${missing.join(', ')}`);
}

// Fail fast: lebih baik server TIDAK mau jalan daripada jalan dengan secret lemah.
const accessSecret = process.env.JWT_ACCESS_SECRET;
if (accessSecret.length < 32 || accessSecret.toLowerCase().includes('ganti')) {
  throw new Error(
    'JWT_ACCESS_SECRET terlalu lemah. Generate: node -p "crypto.randomBytes(48).toString(\'hex\')"',
  );
}

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
};

const toFloat = (value, fallback) => {
  const n = Number.parseFloat(value);
  return Number.isNaN(n) ? fallback : n;
};

const parseTrustProxy = (value) => {
  if (!value || value === 'false') return false;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
};

const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.includes('*')) {
  throw new Error('CORS_ORIGINS tidak boleh "*". Isi dengan origin frontend yang spesifik.');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: toInt(process.env.PORT, 3000),
  timezone: process.env.APP_TIMEZONE ?? 'Asia/Jakarta',
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  corsOrigins,
  bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, 12),
  db: Object.freeze({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? '',
    timezone: process.env.DB_TIMEZONE ?? '+07:00',
  }),
  jwt: Object.freeze({
    accessSecret,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresDays: toInt(process.env.REFRESH_TOKEN_EXPIRES_DAYS, 7),
  }),
  rental: Object.freeze({
    lateFeeMultiplier: toFloat(process.env.LATE_FEE_MULTIPLIER, 1.5),
  }),
  security: Object.freeze({
    maxFailedLogins: toInt(process.env.MAX_FAILED_LOGINS, 5),
    maxFailedLoginsPerIp: toInt(process.env.MAX_FAILED_LOGINS_PER_IP, 20),
    loginLockMinutes: toInt(process.env.LOGIN_LOCK_MINUTES, 15),
    rateLimitWindowMinutes: toInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 15),
    rateLimitMax: toInt(process.env.RATE_LIMIT_MAX, 300),
    authRateLimitMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  }),
  admin: Object.freeze({
    name: process.env.ADMIN_NAME ?? 'Super Admin',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  }),
});
