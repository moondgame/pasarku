/**
 * QRISku Pro - Vercel Serverless Function (Webhook Notifikasi Pembayaran)
 * Endpoint: https://nama-project.vercel.app/api/webhook
 *
 * Daftarkan URL di atas pada:
 *   - Midtrans Dashboard > Settings > Configuration > Payment Notification URL
 *   - Xendit Dashboard   > Settings > Callbacks > QR Code Paid
 */

const crypto = require('crypto');

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function supabaseRequest(path, options = {}) {
  const baseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!baseUrl || !serviceKey) return null;

  const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Supabase error (${response.status}): ${errText}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function logAudit(actor, action, details) {
  try {
    await supabaseRequest('audit_logs', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ actor, action, details })
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

async function updateTransactionStatus({ orderId, newStatus, gatewayRef, provider, rawPayload }) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { updated: false, reason: 'Supabase env belum dikonfigurasi' };
  }

  // Idempotency: jangan turunkan status transaksi yang sudah 'paid' menjadi 'pending'
  const existing = await supabaseRequest(
    `transactions?order_id=eq.${encodeURIComponent(orderId)}&select=order_id,status&limit=1`
  );
  if (existing && existing.length > 0 && existing[0].status === 'paid' && newStatus === 'pending') {
    return { updated: false, reason: 'Transaksi sudah lunas (ignored duplicate pending)' };
  }

  const patchBody = {
    status: newStatus,
    gateway_provider: provider,
    raw_webhook: rawPayload
  };
  if (gatewayRef) patchBody.gateway_ref = gatewayRef;
  if (newStatus === 'paid') patchBody.paid_at = new Date().toISOString();

  await supabaseRequest(`transactions?order_id=eq.${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(patchBody)
  });

  await logAudit(
    `webhook:${provider}`,
    `STATUS_${newStatus.toUpperCase()}`,
    `Order ${orderId} diperbarui ke status ${newStatus}`
  );

  return { updated: true };
}

function handleMidtransWebhook(payload) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
  if (!serverKey) {
    return { error: 500, message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di Vercel.' };
  }

  const orderId = String(payload.order_id || '');
  const statusCode = String(payload.status_code || '');
  const grossAmount = String(payload.gross_amount || '');
  const receivedSig = String(payload.signature_key || '').toLowerCase();

  // Rumus resmi Midtrans: SHA512(order_id + status_code + gross_amount + ServerKey)
  const expectedSig = crypto
    .createHash('sha512')
    .update(orderId + statusCode + grossAmount + serverKey)
    .digest('hex')
    .toLowerCase();

  if (!receivedSig || !safeEqual(receivedSig, expectedSig)) {
    return { error: 403, message: 'Signature Midtrans tidak valid.' };
  }

  const txStatus = String(payload.transaction_status || '').toLowerCase();
  const fraudStatus = String(payload.fraud_status || 'accept').toLowerCase();

  let mappedStatus = 'pending';
  if (txStatus === 'settlement' || (txStatus === 'capture' && fraudStatus === 'accept')) {
    mappedStatus = 'paid';
  } else if (txStatus === 'expire') {
    mappedStatus = 'expired';
  } else if (txStatus === 'cancel' || txStatus === 'deny' || txStatus === 'failure') {
    mappedStatus = 'failed';
  } else if (txStatus === 'refund' || txStatus === 'partial_refund') {
    mappedStatus = 'refunded';
  }

  return {
    provider: 'midtrans',
    orderId,
    gatewayRef: String(payload.transaction_id || ''),
    newStatus: mappedStatus
  };
}

function handleXenditWebhook(headers, payload) {
  const expectedToken = process.env.XENDIT_CALLBACK_TOKEN || '';
  if (!expectedToken) {
    return { error: 500, message: 'XENDIT_CALLBACK_TOKEN belum dikonfigurasi di Vercel.' };
  }

  const receivedToken = String(headers['x-callback-token'] || '');
  if (!receivedToken || !safeEqual(receivedToken, expectedToken)) {
    return { error: 403, message: 'x-callback-token Xendit tidak valid.' };
  }

  // Mendukung payload Xendit API v2 (qr.payment) maupun format v1
  const eventType = String(payload.event || '').toLowerCase();
  const data = payload.data || payload;
  const orderId = String(data.reference_id || data.external_id || data.qr_code?.external_id || '');
  const rawStatus = String(data.status || '').toUpperCase();

  if (!orderId) {
    return { error: 400, message: 'reference_id tidak ditemukan pada payload Xendit.' };
  }

  let mappedStatus = 'pending';
  if (
    eventType === 'qr.payment' && rawStatus === 'SUCCEEDED' ||
    ['COMPLETED', 'PAID', 'SUCCEEDED'].includes(rawStatus)
  ) {
    mappedStatus = 'paid';
  } else if (['FAILED', 'VOIDED'].includes(rawStatus)) {
    mappedStatus = 'failed';
  } else if (['EXPIRED', 'INACTIVE'].includes(rawStatus)) {
    mappedStatus = 'expired';
  } else if (rawStatus === 'REFUNDED') {
    mappedStatus = 'refunded';
  }

  return {
    provider: 'xendit',
    orderId,
    gatewayRef: String(data.id || payload.id || ''),
    newStatus: mappedStatus
  };
}

module.exports = async function handler(req, res) {
  // Health check agar mudah dites dari browser
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'qrisku-pro webhook endpoint',
      gateway: (process.env.PAYMENT_GATEWAY || 'demo').toLowerCase(),
      supabase_connected: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      timestamp: new Date().toISOString()
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Hanya menerima metode POST atau GET.' });
  }

  try {
    const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const isXendit = Boolean(req.headers['x-callback-token']) || String(payload.event || '').startsWith('qr.');
    const isMidtrans = Boolean(payload.signature_key && payload.transaction_status);

    let parsed;
    if (isMidtrans) {
      parsed = handleMidtransWebhook(payload);
    } else if (isXendit) {
      parsed = handleXenditWebhook(req.headers, payload);
    } else {
      return res.status(200).json({
        ok: true,
        ignored: true,
        message: 'Payload webhook diterima tetapi tidak cocok dengan format Midtrans/Xendit (kemungkinan test ping).'
      });
    }

    if (parsed.error) {
      return res.status(parsed.error).json({ ok: false, message: parsed.message });
    }

    const dbResult = await updateTransactionStatus({
      orderId: parsed.orderId,
      newStatus: parsed.newStatus,
      gatewayRef: parsed.gatewayRef,
      provider: parsed.provider,
      rawPayload: payload
    });

    return res.status(200).json({
      ok: true,
      provider: parsed.provider,
      order_id: parsed.orderId,
      status: parsed.newStatus,
      db: dbResult
    });
  } catch (err) {
    console.error('webhook error:', err);
    return res.status(500).json({ ok: false, message: err.message || 'Webhook processing error.' });
  }
};
