# Vehicle Rental API

RESTful API sistem rental kendaraan (motor dan mobil). Tugas kelompok 10 orang sekaligus portofolio.

**Stack:** Node.js + Express 5, MySQL (mysql2), Sequelize 6, JWT (access + refresh token), bcrypt, Joi, helmet, express-rate-limit.

## Fitur

- Autentikasi: register, login, JWT access token (15 menit) + refresh token di cookie httpOnly (rotation), logout, role `admin` / `customer`
- Manajemen kategori dan kendaraan (admin), filter, sorting, pagination
- Penyewaan: cek ketersediaan, cek bentrok jadwal (anti double booking), hitung harga di server
- Alur status rental: `pending -> active -> returned` / `cancelled`, denda keterlambatan
- Pembayaran sederhana dengan validasi nominal
- Log keamanan, deteksi brute force, blokir sementara, rate limiting
- Laporan pendapatan dan kendaraan terlaris
- Koleksi Bruno untuk semua endpoint (`bruno/`)

## Cara install dan menjalankan

Prasyarat: Node.js 20+, MySQL (mis. lewat XAMPP + phpMyAdmin).

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment
cp .env.example .env        # Windows: copy .env.example .env
# Edit .env: isi DB_USER, DB_PASSWORD, dan JWT_ACCESS_SECRET
# Generate secret:
node -p "crypto.randomBytes(48).toString('hex')"

# 3. Buat database KOSONG lewat phpMyAdmin dengan nama sama seperti DB_NAME
#    (default: vehicle_rental_db), collation utf8mb4_general_ci

# 4. Buat tabel dari model Sequelize, lalu isi admin + kategori awal
npm run db:sync
npm run db:seed

# 5. Jalankan
npm run dev        # development (auto-restart)
npm start          # production
```

Cek: buka `http://localhost:3000/api/v1/health`.

Akun admin awal diambil dari `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). **Ganti password default sebelum deploy.**

### Perintah database

| Perintah | Fungsi |
|---|---|
| `npm run db:sync` | Membuat tabel yang belum ada. Aman, tidak mengubah tabel yang sudah ada |
| `npm run db:reset` | Hapus semua tabel lalu buat ulang (data hilang, ditolak jika `NODE_ENV=production`) |
| `npm run db:seed` | Membuat admin dan kategori Motor/Mobil (idempotent) |

Kesepakatan: **tidak memakai `sync({ alter: true })`**. Kalau skema berubah, semua anggota update model lalu `npm run db:reset` di DB lokal masing-masing.

## Test dengan Bruno

1. Buka Bruno, **Open Collection**, pilih folder `bruno/`.
2. Pilih environment **local** (pojok kanan atas).
3. Jalankan berurutan: `auth/Login admin`, `auth/Login customer` (token tersimpan otomatis), lalu folder lain.

Alur lengkap yang disarankan: `auth` (register + 2 login) -> `vehicles` (buat kendaraan) -> `rentals` (cek ketersediaan, buat rental) -> `payments` (bayar) -> `rental-status` (aktifkan, kembalikan) -> `reports`.

Setiap request punya tab **Docs** berisi penjelasan dan versi cURL.

## Struktur folder

```
src/
  config/        env.js (validasi .env), database.js (Sequelize)
  models/        1 file per tabel + index.js (semua relasi)
  routes/        definisi endpoint per modul
  controllers/   baca request, panggil service, kirim response
  services/      logika bisnis (harga, bentrok jadwal, denda, brute force)
  middlewares/   authenticate, authorize, validate, rate-limit, error-handler, validators/
  utils/         app-error, response, pagination, date, token, cookie, db-sync, seed
  app.js
  server.js
bruno/           koleksi Bruno per modul + environments/local.bru
```

## Peta modul ke file

| Modul | File utama |
|---|---|
| 1 Fondasi | `config/*`, `models/*`, `app.js`, `server.js`, `middlewares/error-handler.js`, `utils/*` |
| 2 Auth | `*/auth.*`, `validators/auth.validator.js` |
| 3 Sesi | `*/session.*`, `middlewares/authenticate.js`, `middlewares/authorize.js`, `utils/cookie.js` |
| 4 User | `*/user.*`, `validators/user.validator.js` |
| 5 Kendaraan | `*/category.*`, `*/vehicle.*`, `validators/vehicle.validator.js` |
| 6 Rental (buat sewa) | `*/rental.*` (kecuali status), `validators/rental.validator.js` |
| 7 Rental (alur status) | `*/rental-status.*` |
| 8 Pembayaran | `*/payment.*`, `validators/payment.validator.js` |
| 9 Keamanan | `*/security.*`, `middlewares/rate-limit.js` |
| 10 Laporan dan dokumentasi | `*/report.*`, `bruno/`, README |

## Format response

```json
// Sukses
{ "success": true, "message": "...", "data": {} }
// Sukses list (ada pagination)
{ "success": true, "message": "...", "data": [], "meta": { "page": 1, "limit": 10, "total": 25, "total_pages": 3 } }
// Gagal
{ "success": false, "message": "Validasi gagal", "errors": [{ "field": "email", "message": "..." }] }
```

Status code: 200, 201, 204 (DELETE), 400 (JSON rusak), 401, 403, 404, 409 (konflik/duplikat), 422 (validasi), 429, 500.

## Daftar endpoint

Base URL: `http://localhost:3000/api/v1`. Kolom Akses: **publik**, **login** (semua role), **admin**.

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/health` | publik | Cek API hidup |
| POST | `/auth/register` | publik | Daftar (role selalu customer) |
| POST | `/auth/login` | publik | Login, dapat access token + cookie refresh |
| POST | `/auth/refresh` | cookie | Tukar refresh token (rotation) |
| POST | `/auth/logout` | cookie | Logout perangkat ini |
| POST | `/auth/logout-all` | login | Logout semua perangkat |
| GET | `/users/me` | login | Profil sendiri |
| PATCH | `/users/me` | login | Ubah nama/email sendiri |
| PATCH | `/users/me/password` | login | Ganti password (sesi lama dicabut) |
| GET | `/users` | admin | List user (`page, limit, role, q, sort`) |
| POST | `/users` | admin | Buat user |
| GET | `/users/:id` | admin | Detail user |
| PATCH | `/users/:id` | admin | Ubah user |
| DELETE | `/users/:id` | admin | Hapus user (204) |
| GET | `/categories` `/categories/:id` | publik | Lihat kategori |
| POST PATCH DELETE | `/categories` `/categories/:id` | admin | Kelola kategori |
| GET | `/vehicles` | publik | List (`category, category_id, status, brand, q, min_price, max_price, sort, page, limit`) |
| GET | `/vehicles/:id` | publik | Detail kendaraan |
| POST PATCH DELETE | `/vehicles` `/vehicles/:id` | admin | Kelola kendaraan |
| GET | `/rentals/availability` | login | Cek ketersediaan + estimasi harga |
| POST | `/rentals` | login | Buat rental (status pending) |
| GET | `/rentals` | login | List (customer: milik sendiri, admin: semua) |
| GET | `/rentals/:id` | login | Detail (milik sendiri, atau admin) |
| PATCH | `/rentals/:id/status` | login | Ubah status: lihat tabel transisi di bawah |
| POST | `/payments` | login | Bayar (nominal harus sama dengan tagihan server) |
| GET | `/payments` `/payments/:id` | login | Lihat pembayaran (customer: milik sendiri) |
| PATCH | `/payments/:id` | admin | Refund |
| GET | `/security-logs` | admin | Log keamanan (`event_type, user_id, ip_address, from, to`) |
| GET | `/reports/revenue` | admin | Pendapatan (`from, to, group_by=day\|month`) |
| GET | `/reports/top-vehicles` | admin | Kendaraan terlaris (`from, to, limit`) |

### Transisi status rental

| Dari | Ke | Siapa | Syarat |
|---|---|---|---|
| pending | active | admin | Sudah lunas, kendaraan available |
| pending | cancelled | pemilik / admin | Pembayaran otomatis `refunded` |
| active | returned | admin | Denda dihitung server |

`returned` dan `cancelled` adalah status akhir.

### Aturan bisnis

- **Hari sewa** dihitung inklusif: 10 s/d 12 Des = 3 hari. Total = `price_per_day x hari`, dihitung server.
- **Bentrok jadwal:** rental pending/active pada kendaraan yang sama dengan rentang tanggal beririsan ditolak (409). Pembuatan rental memakai transaksi + `SELECT ... FOR UPDATE` sehingga double booking serentak tidak mungkin lolos.
- **Denda** = `hari telat x (total_price / jumlah hari sewa) x LATE_FEE_MULTIPLIER` (default 1.5). Tarif harian diturunkan dari harga yang sudah disepakati, jadi perubahan harga kendaraan tidak memengaruhi denda.
- **Pembayaran:** simulasi (tanpa payment gateway), langsung berstatus `paid`. Nominal wajib tepat sama dengan sisa tagihan (harga sewa + denda - sudah dibayar).
- **Laporan** memakai zona waktu `DB_TIMEZONE` / `APP_TIMEZONE` (default WIB).

## Catatan keamanan

| Aspek | Penerapan | Alasan |
|---|---|---|
| Password | bcrypt (cost 12), max 72 karakter, tidak pernah di-log atau dikirim balik | bcrypt hanya membaca 72 byte pertama |
| Login | Pesan error sama untuk email salah dan password salah, `bcrypt.compare` tetap jalan walau user tidak ada | Anti user enumeration (termasuk lewat timing) |
| JWT | Algoritma di-pin HS256, access token 15 menit | Mencegah serangan `alg: none` / algorithm confusion |
| Refresh token | String acak, di DB hanya hash SHA-256, cookie httpOnly + SameSite=Strict + path `/api/v1/auth`, sekali pakai (rotation) | DB bocor tidak membocorkan sesi; XSS tidak bisa mencuri token |
| IDOR | Customer hanya bisa akses rental/pembayaran sendiri, akses ke milik orang lain dibalas 404 | Id tidak bisa ditebak-tebak |
| Mass assignment | Joi `stripUnknown`; role, status, total_price, user_id tidak pernah diambil dari body | Client tidak bisa menaikkan role atau menurunkan harga |
| SQL injection | Hanya Sequelize (terparameterisasi); kolom sort lewat whitelist; format tanggal laporan dari peta tetap | Tidak ada string input yang masuk SQL mentah |
| Brute force | 5 login gagal per email / 20 per IP dalam 15 menit -> 429 + `Retry-After`; event `BRUTE_FORCE_DETECTED` dicatat | Email tidak terdaftar diperlakukan sama, jadi tidak bisa dipakai menebak akun |
| Rate limit | Global 300 request / 15 menit; login & register 10 kegagalan / 15 menit | Log pelanggaran dibatasi 1x per IP per jendela supaya tabel log tidak dibanjiri |
| Error | Detail error dan stack trace hanya di log server, client menerima pesan generik | Tidak membocorkan struktur internal |
| Lainnya | helmet, CORS whitelist (bukan `*`), body max 10 KB, `.env` tidak di-commit, server menolak start jika JWT secret lemah | |

### Batasan yang perlu diketahui

- Refresh token memakai rotation tanpa kolom `revoked_at`, jadi **reuse detection** (mencabut semua sesi saat token lama dipakai ulang) belum ada.
- Rental `pending` yang tidak pernah dibayar tetap memblokir jadwal sampai dibatalkan. Idealnya ada job yang membatalkan otomatis setelah X jam.
- Rate limit disimpan di memori proses (cukup untuk 1 instance). Untuk banyak instance perlu store terpusat (mis. Redis).
- Jika di belakang reverse proxy, isi `TRUST_PROXY` dengan benar supaya IP yang dicatat dan dibatasi adalah IP asli.
- Kalau frontend berada di domain berbeda (bukan same-site) saat production, cookie perlu `SameSite=None; Secure` dan perlindungan CSRF tambahan.

## Hal yang perlu disepakati kelompok

Dibandingkan rancangan awal, ada tambahan berikut. Diskusikan sebelum merge:

1. **Library baru:** `helmet`, `express-rate-limit`, `joi`, `nodemon` (dev).
2. **Kolom baru:** `security_logs.identifier` (email yang dicoba, supaya brute force ke email tak terdaftar bisa dideteksi) dan `updated_at` di tabel selain `users`, `refresh_tokens`, `security_logs`.
3. **Metode sinkronisasi skema:** `sync()` biasa + `db:reset` (tanpa `alter`).
4. **Format list:** response list memakai tambahan `meta` untuk pagination.
5. **Swagger** belum dibuat (dokumentasi lewat Bruno + README). Menambah `swagger-ui-express` perlu persetujuan kelompok.
