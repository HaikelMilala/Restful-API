import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { globalLimiter } from './middlewares/rate-limit.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';

const app = express();

// Kalau di belakang reverse proxy (Nginx dsb.), isi TRUST_PROXY supaya req.ip = IP asli user,
// bukan IP proxy. Salah isi bisa bikin IP bisa dipalsukan lewat header X-Forwarded-For.
app.set('trust proxy', env.trustProxy);

app.use(helmet()); // header keamanan HTTP (sekaligus menyembunyikan X-Powered-By)
app.use(
  cors({
    origin: env.corsOrigins, // daftar origin yang diizinkan, bukan "*"
    credentials: true, // izinkan cookie (refresh token) dikirim lintas origin
  }),
);
app.use(globalLimiter);
app.use(express.json({ limit: '10kb' })); // batasi ukuran body
app.use(cookieParser());

app.use('/api/v1', routes);

app.use(notFoundHandler);
app.use(errorHandler); // HARUS paling akhir

export default app;
