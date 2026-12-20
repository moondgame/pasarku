# QRISku Pro — Vercel + Supabase + Payment Gateway (Midtrans / Xendit)

Aplikasi web **POS & Generator QRIS Dinamis** lengkap siap deploy ke **Vercel**, dengan penyimpanan cloud **Supabase**, sistem **Login (Admin & Kasir)**, **Panel Admin**, **Rekening Bank Konvensional & Digital**, **Struk Digital**, **Export CSV**, dan backend serverless otomatis untuk **Payment Gateway**.

---

## 1. Isi Folder

| File | Fungsi |
|------|--------|
| `index.html` | Antarmuka utama QRISku Pro (Login, POS Kasir, QRIS Dinamis EMVCo, Riwayat, Export CSV, Dashboard Grafik, Manajemen Akun, Pengaturan Bank & API) |
| `package.json` | Metadata project Node.js (>=18) tanpa dependency berat |
| `vercel.json` | Konfigurasi routing API serverless & security headers Vercel |
| `supabase-schema.sql` | Skema tabel database PostgreSQL (`store_settings`, `app_users`, `transactions`, `audit_logs`) + RLS |
| `.env.example` | Contoh daftar Environment Variables untuk diisi di Vercel |
| `api/create-qris.js` | Backend serverless untuk membuat QRIS dinamis ke Midtrans / Xendit & menyimpan transaksi ke Supabase |
| `api/webhook.js` | Backend serverless penerima notifikasi otomatis (webhook) pembayaran lunas + verifikasi signature |

---

## 2. Akun Login Default

- **Admin**: `admin` / `admin123`
- **Kasir**: `kasir` / `kasir123`

> **PENTING:** Segera ubah password bawaan melalui tab **Manajemen Akun** setelah login pertama kali.

---

## 3. Cara Setup dari 0 (Pemula)

### Langkah A — Siapkan Database Supabase
1. Buka [supabase.com](https://supabase.com), buat project baru.
2. Masuk ke menu **SQL Editor** → **New query**.
3. Copy seluruh isi file `supabase-schema.sql` lalu tempel dan klik **Run**.
4. Masuk ke **Project Settings** → **API**, catat:
   - `Project URL` → untuk `SUPABASE_URL`
   - `anon public key` → untuk input di halaman **Toko, Bank & API** pada web
   - `service_role secret key` → **HANYA** untuk `SUPABASE_SERVICE_ROLE_KEY` di Vercel (jangan ditaruh di frontend!)

### Langkah B — Upload ke GitHub
1. Buat repository baru di GitHub (contoh: `qrisku-pro`).
2. Extract file `qrisku-pro-vercel.zip`, lalu upload seluruh isinya (`index.html`, `package.json`, `vercel.json`, `supabase-schema.sql`, `.env.example`, `README.md`, dan folder `api/`) ke root repository.

### Langkah C — Deploy ke Vercel
1. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repository `qrisku-pro`.
2. Framework Preset biarkan **Other** (tidak perlu Build Command).
3. Buka bagian **Environment Variables**, tambahkan variabel dari `.env.example`:
   - `PAYMENT_GATEWAY` (`demo`, `midtrans`, atau `xendit`)
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `MIDTRANS_SERVER_KEY` & `MIDTRANS_IS_PRODUCTION` (jika pakai Midtrans)
   - `XENDIT_SECRET_KEY` & `XENDIT_CALLBACK_TOKEN` (jika pakai Xendit)
4. Klik **Deploy**. Setelah selesai, kamu akan mendapatkan URL seperti `https://qrisku-pro.vercel.app`.
5. Tes endpoint backend dengan membuka di browser:
   - `https://domain-kamu.vercel.app/api/create-qris`
   - `https://domain-kamu.vercel.app/api/webhook`

### Langkah D — Sambungkan Webhook Payment Gateway (Pembayaran Asli)
> Catatan penting: file HTML/JS statis saja tidak bisa memvalidasi uang masuk otomatis ke rekening bank. Pembayaran asli + pencairan otomatis ke bank konvensional/digital membutuhkan akun merchant **Midtrans** atau **Xendit**.

- **Midtrans**:
  1. Dashboard Midtrans → **Settings** → **Configuration** → **Payment Notification URL**.
  2. Isi: `https://domain-kamu.vercel.app/api/webhook`
  3. Pastikan fitur **QRIS** sudah diaktifkan dan `MIDTRANS_SERVER_KEY` sudah benar di Vercel.
- **Xendit**:
  1. Dashboard Xendit → **Settings** → **Callbacks** → bagian **QR Code Paid**.
  2. Isi: `https://domain-kamu.vercel.app/api/webhook`
  3. Salin **Verification Token** ke Environment Variable `XENDIT_CALLBACK_TOKEN` di Vercel.
  4. Redeploy project Vercel agar variabel terbaru terbaca.

### Langkah E — Hubungkan UI ke Supabase (Opsional Sync Multi-Perangkat)
1. Login sebagai **Admin** di web QRISku Pro kamu.
2. Buka tab **Toko, Bank & API**.
3. Isi **Supabase Project URL** dan **Supabase Anon Public Key** → klik **Tes Koneksi Supabase**.
4. Atur nama toko, kota, jenis bank (konvensional/digital), dan nomor rekening tujuan pencairan.
5. Klik **Simpan Semua Pengaturan**.

---

## 4. Checklist Keamanan Sebelum Live Publik
- [ ] Ganti password default `admin` dan `kasir`.
- [ ] Pastikan `SUPABASE_SERVICE_ROLE_KEY`, `MIDTRANS_SERVER_KEY`, dan `XENDIT_SECRET_KEY` **hanya** ada di Vercel Environment Variables.
- [ ] Jika nanti dipakai multi-cabang publik, perketat Row Level Security (RLS) Supabase menggunakan Supabase Auth.
- [ ] Selalu uji terlebih dahulu di mode **Sandbox / Development** sebelum mengganti ke mode **Production**.
