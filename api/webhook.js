import crypto from 'node:crypto';

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, private');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan' });
  }

  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || secret.length < 16) {
    return res.status(503).json({ error: 'PAYMENT_WEBHOOK_SECRET belum dikonfigurasi di server' });
  }

  const sigHeader = req.headers['x-pasarku-signature'] || '';
  const tsHeader = Number(req.headers['x-pasarku-timestamp'] || 0);

  // Anti-replay attack: tolak webhook yang usianya lebih dari 5 menit
  const nowSec = Math.floor(Date.now() / 1000);
  if (!tsHeader || Math.abs(nowSec - tsHeader) > 300) {
    return res.status(401).json({ error: 'Timestamp webhook kedaluwarsa atau tidak valid' });
  }

  const payload = JSON.stringify(req.body || {});
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${tsHeader}.${payload}`)
    .digest('hex');

  if (!timingSafeMatch(sigHeader, expectedSig)) {
    return res.status(401).json({ error: 'Signature webhook tidak valid' });
  }

  const { orderId, status } = req.body || {};
  const allowedStatus = ['paid', 'expired', 'failed', 'refunded'];
  if (!orderId || !allowedStatus.includes(status)) {
    return res.status(400).json({ error: 'Payload webhook tidak valid' });
  }

  // Di produksi: update tabel orders di Supabase menggunakan SUPABASE_SERVICE_ROLE_KEY
  return res.status(200).json({ received: true, orderId, status });
}
