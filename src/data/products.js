export const CATEGORIES = [
  'Semua',
  'Elektronik',
  'Fashion',
  'Kendaraan',
  'Rumah',
  'Olahraga',
  'Buku',
];

export const LOCATIONS = ['Semua Lokasi', 'Jakarta', 'Bandung', 'Surabaya', 'Medan', 'Yogyakarta', 'Bekasi', 'Online'];

export const INITIAL_PRODUCTS = [
  {
    id: 'iphone-14-pro-256',
    name: 'iPhone 14 Pro 256GB',
    category: 'Elektronik',
    condition: 'Bekas',
    image: 'https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?auto=format&fit=crop&w=800&q=80',
    description: 'Layar Super Retina XDR 6.1 inci dengan ProMotion 120Hz, kamera 48MP ProRAW, Face ID aktif, dan battery health di atas 88%.',
    offers: [
      { id: 'off-1', seller: 'GadgetMurah', city: 'Bandung', price: 9200000, rating: 4.5, sold: 11, stock: 2 },
      { id: 'off-2', seller: 'TokoBudi', city: 'Jakarta', price: 9500000, rating: 4.8, sold: 23, stock: 4 },
      { id: 'off-3', seller: 'ResmiStore', city: 'Surabaya', price: 9800000, rating: 4.9, sold: 45, stock: 5 },
    ],
  },
  {
    id: 'nike-air-max-270',
    name: 'Sepatu Nike Air Max 270',
    category: 'Fashion',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    description: 'Sepatu lari dan kasual dengan bantalan Max Air super empuk. Original box lengkap, tersedia ukuran 39–44.',
    offers: [
      { id: 'off-4', seller: 'ShoesKing', city: 'Medan', price: 680000, rating: 4.3, sold: 34, stock: 8 },
      { id: 'off-5', seller: 'SneakerID', city: 'Jakarta', price: 750000, rating: 4.7, sold: 88, stock: 12 },
    ],
  },
  {
    id: 'macbook-air-m2-8gb',
    name: 'MacBook Air M2 8GB/256GB',
    category: 'Elektronik',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=800&q=80',
    description: 'Chip Apple M2 bertenaga dengan daya tahan baterai hingga 18 jam. Layar Liquid Retina 13.6 inci, garansi resmi.',
    offers: [
      { id: 'off-6', seller: 'AppleStore99', city: 'Jakarta', price: 16500000, rating: 5.0, sold: 12, stock: 3 },
    ],
  },
  {
    id: 'sofa-minimalis-3',
    name: 'Sofa Minimalis 3 Seater',
    category: 'Rumah',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    description: 'Sofa modern kain linen lembut dengan rangka kayu jati solid. Cocok untuk ruang tamu minimalis.',
    offers: [
      { id: 'off-7', seller: 'FurniturePro', city: 'Bekasi', price: 2800000, rating: 4.6, sold: 7, stock: 4 },
    ],
  },
  {
    id: 'raket-yonex',
    name: 'Raket Badminton Yonex Astrox',
    category: 'Olahraga',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80',
    description: 'Raket karbon ringan dengan tarikan maksimal 30 lbs. Bonus grip dan tas pelindung.',
    offers: [
      { id: 'off-8', seller: 'SportZone', city: 'Yogyakarta', price: 450000, rating: 4.8, sold: 156, stock: 20 },
    ],
  },
  {
    id: 'honda-beat-2022',
    name: 'Honda Beat 2022',
    category: 'Kendaraan',
    condition: 'Bekas',
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    description: 'Surat lengkap (STNK & BPKB), pajak hidup, servis rutin dealer resmi, kilometer rendah.',
    offers: [
      { id: 'off-9', seller: 'MotoJaya', city: 'Surabaya', price: 14500000, rating: 4.7, sold: 3, stock: 1 },
    ],
  },
  {
    id: 'atomic-habits',
    name: 'Buku Atomic Habits (ID)',
    category: 'Buku',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
    description: 'Buku pengembangan diri karya James Clear edisi Bahasa Indonesia. Softcover, kertas bookpaper nyaman dibaca.',
    offers: [
      { id: 'off-10', seller: 'BukuMurahID', city: 'Online', price: 85000, rating: 4.9, sold: 302, stock: 50 },
    ],
  },
  {
    id: 'sony-wh1000xm5',
    name: 'Headphone Wireless ANC',
    category: 'Elektronik',
    condition: 'Baru',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    description: 'Active Noise Cancellation kelas atas, baterai hingga 30 jam, suara jernih untuk kerja dan hiburan.',
    offers: [
      { id: 'off-11', seller: 'AudioNusantara', city: 'Jakarta', price: 1890000, rating: 4.9, sold: 64, stock: 9 },
      { id: 'off-12', seller: 'SoundLab', city: 'Bandung', price: 1799000, rating: 4.7, sold: 29, stock: 6 },
    ],
  },
];
