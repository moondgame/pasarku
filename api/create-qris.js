/**
 * QRISku Pro - Vercel Serverless Function
 * Endpoint:
 *   POST /api/create-qris -> Membuat QRIS dinamis lewat Midtrans / Xendit / Demo
 *   GET  /api/create-qris?orderId=QRP-... -> Cek status transaksi terbaru dari Supabase
 */

const DEFAULT_EXPIRY_MINUTES = 15;

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function generateOrderId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `QRP-${y}${m}${d}-${rand}`;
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

async function createMidtransQris({ orderId, amount, customerName }) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error('MIDTRANS_SERVER_KEY belum diisi di Vercel Environment Variables.');
  }
  const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';
  const apiUrl = isProd
    ? 'https://api.midtrans.com/v2/charge'
    : 'https://api.sandbox.midtrans.com/v2/charge';

  const auth = Buffer.from(`${serverKey}:`).toString('base64');
  const payload = {
    payment_type: 'qris',
    transaction_details: {
      order_id: orderId,
      gross_amount: amount
    },
    qris: {
      acquirer: 'gopay'
    },
    custom_expiry: {
      expiry_duration: DEFAULT_EXPIRY_MINUTES,
      unit: 'minute'
    },
    customer_details: {
      first_name: customerName || 'Pelanggan QRISku'
    }
  };

  const resp = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`
    },
    body: JSON.stringify(payload)
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || (data.status_code && !['200', '201'].includes(String(data.status_code)))) {
    throw new Error(data.status_message || `Midtrans HTTP ${resp.status}`);
  }

  const qrAction = Array.isArray(data.actions)
    ? data.actions.find((a) => a.name === 'generate-qr-code' || a.name === 'generate-qr-code-v2')
    : null;

  const expiresAt = data.expiry_time
    ? new Date(data.expiry_time.replace(' ', 'T') + '+07:00').toISOString()
    : new Date(Date.now() + DEFAULT_EXPIRY_MINUTES * 60 * 1000).toISOString();

  return {
    provider: 'midtrans',
    environment: isProd ? 'production' : 'sandbox',
    order_id: data.order_id || orderId,
    gateway_ref: data.transaction_id || orderId,
    qr_string: data.qr_string || '',
    qr_image_url: qrAction ? qrAction.url : '',
    expires_at: expiresAt,
    raw: data
  };
}

async function createXenditQris({ orderId, amount }) {
  const secretKey = process.env.XENDIT_SECRET_KEY;
  if (!secretKey) {
    throw new Error('XENDIT_SECRET_KEY belum diisi di Vercel Environment Variables.');
  }

  const auth = Buffer.from(`${secretKey}:`).toString('base64');
  const expiresAt = new Date(Date.now() + DEFAULT_EXPIRY_MINUTES * 60 * 1000).toISOString();

  const payload = {
    reference_id: orderId,
    type: 'DYNAMIC',
    currency: 'IDR',
    amount,
    expires_at: expiresAt
  };

  const resp = await fetch('https://api.xendit.co/qr_codes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-version': '2022-07-31',
      Authorization: `Basic ${auth}`
    },
    body: JSON.stringify(payload)
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.message || `Xendit HTTP ${resp.status}`);
  }

  return {
    provider: 'xendit',
    environment: secretKey.startsWith('xnd_production_') ? 'production' : 'sandbox',
    order_id: data.reference_id || orderId,
    gateway_ref: data.id || orderId,
    qr_string: data.qr_string || '',
    qr_image_url: '',
    expires_at: data.expires_at || expiresAt,
    raw: data
  };
}

module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // GET: cek status transaksi terbaru dari Supabase (untuk auto-polling kasir)
  if (req.method === 'GET') {
    const orderId = String(req.query.orderId || '').trim();
    if (!orderId) {
      return res.status(200).json({
        ok: true,
        service: 'qrisku-pro create-qris API',
        configured_gateway: (process.env.PAYMENT_GATEWAY || 'demo').toLowerCase(),
        supabase_connected: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
      });
    }

    try {
      const rows = await supabaseRequest(
        `transactions?order_id=eq.${encodeURIComponent(orderId)}&select=order_id,status,amount,paid_at,gateway_provider,gateway_ref,updated_at&limit=1`
      );
      if (!rows || !rows.length) {
        return res.status(404).json({ ok: false, message: 'Transaksi tidak ditemukan di Supabase.' });
      }
      return res.status(200).json({ ok: true, transaction: rows[0] });
    } catch (err) {
      return res.status(500).json({ ok: false, message: err.message });
    }
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method tidak diizinkan. Gunakan POST atau GET.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const amount = Math.round(Number(body.amount));
    if (!Number.isFinite(amount) || amount < 1000 || amount > 10000000) {
      return res.status(400).json({
        ok: false,
        message: 'Nominal QRIS tidak valid. Masukkan angka antara Rp 1.000 sampai Rp 10.000.000.'
      });
    }

    const orderId = String(body.orderId || generateOrderId()).trim().slice(0, 50);
    const customerName = String(body.customerName || '').trim().slice(0, 100);
    const notes = String(body.notes || '').trim().slice(0, 250);
    const cashierUsername = String(body.cashierUsername || 'kasir').trim().slice(0, 60);
    const bankTarget = String(body.bankTarget || '').trim().slice(0, 120);
    const feeAmount = Math.max(0, Math.round(Number(body.feeAmount || 0)));
    const netAmount = Math.max(0, amount - feeAmount);
    const items = Array.isArray(body.items) ? body.items : [];

    const envGateway = String(process.env.PAYMENT_GATEWAY || 'demo').toLowerCase();
    const requestedMode = String(body.gatewayMode || envGateway).toLowerCase();
    const activeGateway = ['midtrans', 'xendit', 'demo'].includes(requestedMode)
      ? (envGateway === 'demo' ? 'demo' : requestedMode)
      : envGateway;

    // Jika masih mode demo atau server key belum diset, kembalikan instruksi mode demo tanpa error 500
    if (
      activeGateway === 'demo' ||
      (activeGateway === 'midtrans' && !process.env.MIDTRANS_SERVER_KEY) ||
      (activeGateway === 'xendit' && !process.env.XENDIT_SECRET_KEY)
    ) {
      return res.status(200).json({
        ok: true,
        mode: 'demo',
        order_id: orderId,
        amount,
        expires_at: new Date(Date.now() + DEFAULT_EXPIRY_MINUTES * 60 * 1000).toISOString(),
        message:
          activeGateway === 'demo'
            ? 'Mode Demo aktif. QRIS dinamis dibuat di sisi browser (EMVCo CRC-16).'
            : `API Key untuk ${activeGateway.toUpperCase()} belum dikonfigurasi di Vercel. Fallback ke Mode Demo.`
      });
    }

    let result;
    if (activeGateway === 'midtrans') {
      result = await createMidtransQris({ orderId, amount, customerName });
    } else if (activeGateway === 'xendit') {
      result = await createXenditQris({ orderId, amount });
    } else {
      return res.status(400).json({ ok: false, message: `Gateway tidak dikenal: ${activeGateway}` });
    }

    // Simpan transaksi pending ke Supabase jika ENV tersedia
    let savedToSupabase = false;
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        await supabaseRequest('transactions', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({
            order_id: result.order_id,
            amount,
            fee_amount: feeAmount,
            net_amount: netAmount,
            customer_name: customerName,
            notes,
            items,
            payment_method: 'QRIS',
            gateway_provider: result.provider,
            gateway_ref: result.gateway_ref,
            qr_string: result.qr_string,
            qr_image_url: result.qr_image_url,
            status: 'pending',
            cashier_username: cashierUsername,
            bank_target: bankTarget,
            expires_at: result.expires_at
          })
        });
        savedToSupabase = true;
      } catch (dbErr) {
        console.error('Gagal menyimpan transaksi ke Supabase:', dbErr.message);
      }
    }

    return res.status(200).json({
      ok: true,
      mode: result.provider,
      environment: result.environment,
      order_id: result.order_id,
      amount,
      gateway_ref: result.gateway_ref,
      qr_string: result.qr_string,
      qr_image_url: result.qr_image_url,
      expires_at: result.expires_at,
      saved_to_supabase: savedToSupabase
    });
  } catch (err) {
    console.error('create-qris error:', err);
    return res.status(500).json({
      ok: false,
      message: err.message || 'Terjadi kesalahan saat membuat transaksi QRIS.'
    });
  }
};
