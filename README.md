# Pasarku v4 — Maxed Out & Security Hardened

Marketplace jual beli & perbandingan harga antar toko berbasis React + Vite + Vercel Serverless API + Supabase RLS Blueprint.

## Fitur Utama v4
- **Perbandingan Produk Berdampingan** (hingga 4 produk sekaligus via tray mengambang).
- **Detail Produk Multi-Tab**: Bandingkan Toko termurah, Spesifikasi lengkap, Ulasan dengan filter bintang, Salin Link Produk, dan Laporan Produk mencurigakan.
- **Keranjang Per Toko**: Checkbox pilih item, batas stok otomatis, dan tombol pakai voucher terbaik otomatis.
- **Checkout Aman**: Buku alamat tersimpan, kurir + asuransi, verifikasi PIN transaksi >= Rp 5.000.000, kode bayar QRIS/VA, idempotency key, dan integrasi `/api/checkout`.
- **Pesanan Saya**: Filter tab status, timeline pelacakan, Konfirmasi Bayar, Terima Barang, Ajukan Retur, Cetak Invoice, dan Ekspor CSV aman.
- **Seller Center & Audit Log**: Statistik omzet, grafik sebaran kategori, Tambah/Edit/Hapus produk, update resi pesanan masuk, dan ekspor Audit Log JSON.
- **Akun & Keamanan**: PBKDF2-SHA256 + salt acak, password strength meter, lockout brute-force 5x, OTP 2FA, timeout sesi 30 menit, dan tombol hapus semua data lokal (UU PDP).
- **Dark Mode, PWA (`manifest.webmanifest` + `sw.js`), SEO & ErrorBoundary**.

## Menjalankan Lokal
```bash
npm install
npm run dev
```

## Deploy ke Vercel
1. Upload isi folder ini ke repository GitHub (`moondgame/pasarku`).
2. Pastikan `.env` tidak pernah ikut di-commit (`.gitignore` sudah memblokir).
3. Di Vercel Dashboard → Project Settings → Environment Variables, isi variabel dari `.env.example`.
4. Jalankan `supabase-schema.sql` di SQL Editor Supabase agar database & RLS aktif.
5. Redeploy — header keamanan di `vercel.json` dan serverless API di `/api/*` otomatis aktif.
