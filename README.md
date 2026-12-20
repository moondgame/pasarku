# Pasarku v5 — Material You Editorial & Kinetic Motion

Marketplace jual beli & perbandingan harga antar toko berbasis React + Vite + Vercel Serverless API + Supabase RLS Blueprint dengan sistem desain **Material You (M3)** dan animasi halus berbasis **GSAP**, **Lenis**, dan **Motion**.

## Pembaruan Utama v5
- **4 Palet Warna Material You (Light & Dark)**: **Pandan**, **Terakota**, **Samudera**, dan **Telang** yang dapat diganti langsung dari topbar dan tersimpan otomatis.
- **Tata Letak Band Full-Bleed Tanpa Garis Pembatas**: Setiap seksi (Hero, Keunggulan & Voucher, Flash Sale, Katalog, Footer) memakai kontras permukaan tonal dengan indikator navigasi dot mengambang.
- **Tipografi Editorial**: Kombinasi **Bricolage Grotesque** (heading), **Plus Jakarta Sans** (UI & body), dan **JetBrains Mono** (harga, countdown, voucher).
- **Kinetic Motion & Aksesibilitas**:
  - **Lenis + GSAP ScrollTrigger** untuk smooth scroll, progress bar navbar, transisi antar band, dan pause scroll otomatis saat modal/drawer terbuka.
  - **SplitHeading** animasi judul per kata.
  - **Motion (`motion/react`)** dengan spring micro-interaction kartu produk, wishlist pop, tombol feedback `Ditambah`, badge pop, dan `MotionConfig reducedMotion="user"`.
  - **ProductSkeleton** tonal shimmer saat pergantian filter katalog.
- **Seluruh Fitur Keamanan v4 Tetap Utuh**: Header HTTPS/HSTS & CSP (`vercel.json`), validasi server `/api/checkout`, idempotency key, webhook `/api/webhook`, Supabase RLS schema, PBKDF2-SHA256 + lockout brute-force, OTP 2FA, PIN transaksi, Audit Log JSON, dan CSV Formula-Injection protection.

## Menjalankan Lokal
```bash
npm install
npm run dev
```

## Build Produksi
```bash
npm run build
```

## Deploy ke Vercel
1. Upload isi folder ini ke repository GitHub (`moondgame/pasarku`).
2. Pastikan `.env` tidak pernah ikut di-commit (`.gitignore` sudah memblokir).
3. Di Vercel Dashboard → Project Settings → Environment Variables, isi variabel sesuai `.env.example`.
4. Jalankan `supabase-schema.sql` di SQL Editor Supabase agar database & RLS aktif.
5. Redeploy — header keamanan di `vercel.json`, chunk splitting di `vite.config.js`, dan `/api/*` otomatis aktif.
