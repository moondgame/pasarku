# Arsitektur Keamanan Pasarku v4

Dokumen ini menjelaskan lapisan pertahanan yang aktif di `pasarku-v4` dan langkah wajib untuk keamanan produksi penuh.

## 1. Anti-Penyadapan & Keamanan Transport
- **HTTPS/TLS + HSTS (`vercel.json`)**: `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- **No Source Maps (`vite.config.js`)**: `sourcemap: false` pada build produksi.
- **Service Worker Aman (`public/sw.js`)**: Tidak pernah meng-cache endpoint `/api/*`, `POST`, atau Supabase.

## 2. Pertahanan Browser (OWASP Hardening)
- **Content Security Policy (CSP)**: `script-src 'self'` (tanpa `'unsafe-inline'` maupun `'unsafe-eval'`), `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `upgrade-insecure-requests`.
- **Anti-Clickjacking**: `X-Frame-Options: DENY`.
- **Anti-MIME Sniffing**: `X-Content-Type-Options: nosniff`.
- **Referrer & Permissions Policy**: Mematikan akses kamera, mikrofon, geolokasi, USB, dan sensor secara default.
- **Cross-Origin Isolation**: `COOP: same-origin` dan `CORP: same-origin`.

## 3. Anti-XSS, Injeksi & Manipulasi Data
- Semua input pengguna dibersihkan melalui `sanitizeText()` dan URL gambar divalidasi hanya `https://` atau path relatif `/` lewat `sanitizeImageUrl()`.
- `safeJsonParse()` memblokir key berbahaya (`__proto__`, `constructor`, `prototype`) untuk mencegah Prototype Pollution.
- Ekspor CSV pesanan menggunakan `escapeCsvCell()` untuk mencegah CSV Formula Injection (`=`, `+`, `-`, `@`).
- `localStorage` dilindungi envelope checksum (`loadProtected` / `saveProtected`) untuk mendeteksi manipulasi manual dan menampilkan peringatan keamanan.

## 4. Autentikasi & Proteksi Akun
- Password & PIN transaksi di-hash memakai **Web Crypto PBKDF2-SHA256 (120.000 iterasi) + salt acak 16-byte**.
- Anti brute-force: terkunci 60 detik setelah 5 kali percobaan gagal login.
- Verifikasi OTP 2FA 6 digit untuk login sesi baru + timeout otomatis 30 menit.
- Konfirmasi PIN 6 digit untuk checkout bernilai >= Rp 5.000.000.
- Seluruh aktivitas sensitif tercatat di **Audit Log** dan bisa diunduh dalam format JSON.

## 5. Keamanan Server-Side (`api/` + `supabase-schema.sql`)
- **`/api/checkout`**: Tidak pernah mempercayai harga dari browser. Harga, stok, ongkir, asuransi, dan voucher dihitung ulang di server. Dilengkapi rate limiter, validasi `Content-Type`, dan `X-Idempotency-Key`.
- **`/api/webhook`**: Verifikasi tanda tangan **HMAC-SHA256** menggunakan `crypto.timingSafeEqual()` dan batas timestamp 5 menit (anti-replay attack).
- **`supabase-schema.sql`**: Mengaktifkan **Row Level Security (RLS)** ketat pada semua tabel; pembeli tidak bisa memalsukan `role` admin atau mengubah `status`/`total` pesanan langsung dari browser.

## Catatan Jujur
Keamanan 100% di sisi browser saja mustahil mencegah penyerang tingkat lanjut memodifikasi kode lokal. Untuk transaksi uang sungguhan, aktifkan:
1. Supabase project + jalankan `supabase-schema.sql`.
2. Payment gateway resmi (Midtrans / Xendit / Tripay / Duitku) dengan verifikasi webhook `/api/webhook`.
3. Isi Environment Variables di Vercel (`SUPABASE_SERVICE_ROLE_KEY`, `PAYMENT_WEBHOOK_SECRET`, `APP_ORIGIN`) — **jangan** beri prefix `VITE_` pada kunci rahasia.
4. Aktifkan Vercel Firewall / Rate Limiting dan Upstash Redis untuk rate limit persisten multi-region.
5. Aktifkan 2FA pada akun GitHub, Vercel, dan Supabase kamu.
