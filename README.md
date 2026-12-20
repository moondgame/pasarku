# Pasarku v2

Marketplace modern berbasis **React + Vite** dengan fitur pengelompokan produk & perbandingan harga antar penjual.

## Perbaikan Utama di Versi 2
- Struktur folder modular (`src/components`, `src/data`, `src/utils`).
- Pengelompokan produk otomatis: barang yang sama (mis. *iPhone 14 Pro 256GB* dari 3 penjual) tampil dalam 1 kartu dengan label harga termurah.
- Foto produk nyata & ikon vektor `lucide-react` (menggantikan emoji).
- Filter lengkap: Kategori, Kondisi (Baru/Bekas), Lokasi, Rentang Harga, Pencarian, dan Urutkan.
- Fitur **Wishlist**, **Keranjang**, **Form Jual Barang**, dan **Akun/Login** tersimpan di `localStorage`.
- Favicon khusus Pasarku, meta tag SEO/Open Graph, grid responsif 4→3→2 kolom, dan Footer lengkap.

## Cara Menjalankan
```bash
npm install
npm run dev
```

## Deploy ke Vercel
Push isi folder ini ke GitHub `moondgame/pasarku`, lalu Vercel akan otomatis build & deploy.
