import crypto from 'node:crypto';

// Best-effort in-memory rate limit (di produksi skala besar gunakan Upstash Redis / Vercel WAF)
const RATE_MAP = new Map();
const IDEMPOTENCY_MAP = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_REQ_PER_WINDOW = 15;

// Katalog harga otoritatif fallback (di produksi WAJIB ambil langsung dari Supabase via SERVICE_ROLE_KEY)
const AUTHORITATIVE_OFFERS = {
  'off-1': { productId: 'iphone-14-pro-256', name: 'iPhone 14 Pro 256GB Second Mulus Garansi Resmi', seller: 'GadgetMurah', price: 9200000, stock: 2 },
  'off-2': { productId: 'iphone-14-pro-256', name: 'iPhone 14 Pro 256GB Second Mulus Garansi Resmi', seller: 'TokoBudi', price: 9500000, stock: 4 },
  'off-3': { productId: 'iphone-14-pro-256', name: 'iPhone 14 Pro 256GB Second Mulus Garansi Resmi', seller: 'ResmiStore', price: 9800000, stock: 5 },
  'off-4': { productId: 'nike-air-max-270', name: 'Sepatu Nike Air Max 270 Original Box', seller: 'ShoesKing', price: 680000, stock: 8 },
  'off-5': { productId: 'nike-air-max-270', name: 'Sepatu Nike Air Max 270 Original Box', seller: 'SneakerID', price: 750000, stock: 12 },
  'off-6': { productId: 'macbook-air-m2-8gb', name: 'MacBook Air M2 8GB/256GB Garansi iBox', seller: 'AppleStore99', price: 16500000, stock: 3 },
  'off-7': { productId: 'sofa-minimalis-3', name: 'Sofa Minimalis 3 Seater Kain Linen Premium', seller: 'FurniturePro', price: 2800000, stock: 4 },
  'off-8': { productId: 'raket-yonex', name: 'Raket Badminton Yonex Astrox Carbon + Grip & Tas', seller: 'SportZone', price: 450000, stock: 20 },
  'off-9': { productId: 'honda-beat-2022', name: 'Honda Beat CBS 2022 Surat Lengkap Pajak Hidup', seller: 'MotoJaya', price: 14500000, stock: 1 },
  'off-10': { productId: 'atomic-habits', name: 'Buku Atomic Habits Edisi Bahasa Indonesia Original', seller: 'BukuMurahID', price: 85000, stock: 50 },
  'off-11': { productId: 'sony-wh1000xm5', name: 'Headphone Wireless ANC Bluetooth 5.3 Bass Mantap', seller: 'SoundLab', price: 1799000, stock: 6 },
  'off-12': { productId: 'sony-wh1000xm5', name: 'Headphone Wireless ANC Bluetooth 5.3 Bass Mantap', seller: 'AudioNusantara', price: 1890000, stock: 9 },
};

const SHIPPING_COST = { reguler: 18000, hemat: 10000, express: 32000, instan: 45000 };
const INSURANCE_FEE = 2500;
const VOUCHERS = {
  PASARHEMAT: { minSpend: 100000, type: 'percent', value: 10, maxDiscount: 100000 },
  GRATISONGKIR: { minSpend: 50000, type: 'shipping', value: 25000, maxDiscount: 25000 },
  BARU50K: { minSpend: 300000, type: 'fixed', value: 50000, maxDiscount: 50000 },
};

function setSecurityHeaders(res, origin) {
  const allowedOrigin = process.env.APP_ORIGIN || origin || '';
  if (allowedOrigin && origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, private');
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = RATE_MAP.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }
  entry.count += 1;
  RATE_MAP.set(ip, entry);
  return entry.count > MAX_REQ_PER_WINDOW;
}

function cleanStr(val, maxLen = 200) {
  return String(val || '').replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  setSecurityHeaders(res, origin);

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Idempotency-Key');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan' });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' });
  }

  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('application/json')) {
    return res.status(415).json({ error: 'Content-Type harus application/json' });
  }

  const idemKey = cleanStr(req.headers['x-idempotency-key'], 100);
  if (idemKey && IDEMPOTENCY_MAP.has(idemKey)) {
    return res.status(200).json(IDEMPOTENCY_MAP.get(idemKey));
  }

  const body = req.body || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 || rawItems.length > 30) {
    return res.status(400).json({ error: 'Keranjang kosong atau melebihi batas item' });
  }

  const phone = cleanStr(body.phone, 20);
  const address = cleanStr(body.address, 400);
  if (!/^(\+62|62|0)8[1-9][0-9]{7,12}$/.test(phone.replace(/[\s-]/g, ''))) {
    return res.status(400).json({ error: 'Format nomor WhatsApp tidak valid' });
  }
  if (address.length < 10) {
    return res.status(400).json({ error: 'Alamat pengiriman terlalu singkat' });
  }

  const shippingId = cleanStr(body.shippingId, 20);
  if (!(shippingId in SHIPPING_COST)) {
    return res.status(400).json({ error: 'Kurir tidak valid' });
  }

  const paymentId = cleanStr(body.paymentId, 20);
  if (!['qris', 'va', 'cod', 'card'].includes(paymentId)) {
    return res.status(400).json({ error: 'Metode pembayaran tidak valid' });
  }

  // Hitung ulang total DI SERVER — jangan pernah percaya harga dari browser!
  let subtotal = 0;
  const verifiedItems = [];

  for (const item of rawItems) {
    const offerId = cleanStr(item?.offerId, 64);
    const qty = Number(item?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return res.status(400).json({ error: 'Jumlah item tidak valid' });
    }
    const authOffer = AUTHORITATIVE_OFFERS[offerId];
    if (!authOffer) {
      return res.status(400).json({ error: 'Produk kustom lokal tidak ada di katalog server', code: 'CUSTOM_LOCAL_ONLY' });
    }
    if (qty > authOffer.stock) {
      return res.status(409).json({ error: `Stok ${authOffer.name} tidak mencukupi` });
    }
    const lineTotal = authOffer.price * qty;
    subtotal += lineTotal;
    verifiedItems.push({
      offerId,
      productId: authOffer.productId,
      name: authOffer.name,
      seller: authOffer.seller,
      variant: cleanStr(item?.variant, 60) || 'Standar',
      unitPrice: authOffer.price,
      qty,
      lineTotal,
    });
  }

  const shippingCost = SHIPPING_COST[shippingId];
  const insurance = body.useInsurance ? INSURANCE_FEE : 0;
  const voucherCode = cleanStr(body.voucherCode, 30).toUpperCase();
  const voucher = VOUCHERS[voucherCode];

  let discountAmount = 0;
  let shippingDiscount = 0;
  if (voucher && subtotal >= voucher.minSpend) {
    if (voucher.type === 'percent') {
      discountAmount = Math.min(voucher.maxDiscount, Math.round((subtotal * voucher.value) / 100));
    } else if (voucher.type === 'fixed') {
      discountAmount = voucher.value;
    } else if (voucher.type === 'shipping') {
      shippingDiscount = Math.min(shippingCost, voucher.value);
    }
  }

  const total = Math.max(0, subtotal - discountAmount) + (shippingCost - shippingDiscount) + insurance;
  const orderId = 'PSK-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const paymentCode =
    paymentId === 'va'
      ? '8808' + String(crypto.randomInt(1000000000, 9999999999))
      : paymentId === 'qris'
        ? `QRIS-PSK-${crypto.randomBytes(6).toString('hex').toUpperCase()}`
        : null;

  const signingSecret = process.env.PAYMENT_WEBHOOK_SECRET || '';
  const signature = signingSecret
    ? crypto.createHmac('sha256', signingSecret).update(`${orderId}:${total}`).digest('hex')
    : null;

  const responsePayload = {
    verifiedByServer: true,
    orderId,
    subtotal,
    shippingCost,
    insurance,
    discountAmount,
    shippingDiscount,
    total,
    paymentId,
    paymentCode,
    status: paymentId === 'cod' ? 'Diproses Penjual (COD)' : 'Menunggu Pembayaran',
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    items: verifiedItems,
    integritySig: signature,
  };

  if (idemKey) {
    IDEMPOTENCY_MAP.set(idemKey, responsePayload);
    if (IDEMPOTENCY_MAP.size > 500) {
      const oldestKey = IDEMPOTENCY_MAP.keys().next().value;
      IDEMPOTENCY_MAP.delete(oldestKey);
    }
  }

  return res.status(200).json(responsePayload);
}
