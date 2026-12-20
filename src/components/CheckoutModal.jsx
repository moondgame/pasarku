import React, { useState, useEffect } from 'react';
import {
  X, ShieldCheck, Ticket, Lock, Copy, MapPin, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { formatRupiah } from '../utils/format.js';
import { isValidPhoneID, sanitizeText, generateRandomHex, hashSecret, safeEqualHex } from '../utils/security.js';
import { SHIPPING_METHODS, PAYMENT_METHODS, VOUCHERS, INSURANCE_FEE } from '../data/products.js';

export default function CheckoutModal({
  open,
  items,
  user,
  addresses,
  initialVoucherCode,
  onSaveAddress,
  onClose,
  onOrderCreated,
  onNotify,
}) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(addresses?.[0]?.text || '');
  const [saveAddr, setSaveAddr] = useState(false);
  const [shippingId, setShippingId] = useState('reguler');
  const [useInsurance, setUseInsurance] = useState(true);
  const [paymentId, setPaymentId] = useState('qris');
  const [voucherCode, setVoucherCode] = useState(initialVoucherCode || '');
  const [pinInput, setPinInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    if (open) {
      setName(user?.name || '');
      setPhone(user?.phone || '');
      setAddress(addresses?.[0]?.text || '');
      setVoucherCode(initialVoucherCode || '');
      setError('');
      setPinInput('');
      setCreatedOrder(null);
    }
  }, [open, initialVoucherCode, user, addresses]);

  if (!open) return null;

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shippingObj = SHIPPING_METHODS.find((m) => m.id === shippingId) || SHIPPING_METHODS[0];
  const insuranceFee = useInsurance ? INSURANCE_FEE : 0;

  const appliedVoucher = VOUCHERS.find(
    (v) => v.code === voucherCode.trim().toUpperCase() && subtotal >= v.minSpend
  );

  let discountAmount = 0;
  let shippingDiscount = 0;
  if (appliedVoucher) {
    if (appliedVoucher.type === 'percent') {
      discountAmount = Math.min(appliedVoucher.maxDiscount, Math.round((subtotal * appliedVoucher.value) / 100));
    } else if (appliedVoucher.type === 'fixed') {
      discountAmount = appliedVoucher.value;
    } else if (appliedVoucher.type === 'shipping') {
      shippingDiscount = Math.min(shippingObj.cost, appliedVoucher.value);
    }
  }

  const grandTotal = Math.max(0, subtotal - discountAmount) + (shippingObj.cost - shippingDiscount) + insuranceFee;
  const requiresPin = Boolean(user?.securityPinHash && grandTotal >= 5000000);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = sanitizeText(name, 60);
    const cleanPhone = sanitizeText(phone, 20);
    const cleanAddr = sanitizeText(address, 360);

    if (cleanName.length < 2) return setError('Isi nama penerima minimal 2 karakter.');
    if (!isValidPhoneID(cleanPhone)) return setError('Nomor WhatsApp tidak valid (contoh: 081234567890).');
    if (cleanAddr.length < 10) return setError('Alamat pengiriman terlalu singkat.');
    if (requiresPin && !/^\d{6}$/.test(pinInput.trim())) {
      return setError('Transaksi >= Rp 5.000.000 wajib konfirmasi 6 digit PIN Keamanan kamu.');
    }

    setSubmitting(true);
    try {
      let verifiedPin = true;
      if (requiresPin) {
        const check = await hashSecret(pinInput.trim(), user.securityPinSalt);
        verifiedPin = safeEqualHex(check.hash, user.securityPinHash);
        if (!verifiedPin) {
          setSubmitting(false);
          return setError('PIN Keamanan tidak cocok.');
        }
      }

      if (saveAddr && cleanAddr.length >= 10) {
        onSaveAddress({ id: 'addr-' + Date.now(), label: cleanName, text: cleanAddr, phone: cleanPhone });
      }

      const idempotencyKey = 'idem-' + generateRandomHex(10);
      let finalOrder = null;

      // Upayakan verifikasi harga & total DI SERVER via Vercel Serverless API
      try {
        const resp = await fetch('/api/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify({
            phone: cleanPhone,
            address: cleanAddr,
            shippingId,
            useInsurance,
            paymentId,
            voucherCode: appliedVoucher?.code || '',
            items: items.map((i) => ({ offerId: i.offerId, variant: i.variant, qty: i.qty })),
          }),
        });

        if (!resp.ok && resp.status !== 404 && resp.status !== 405) {
          const errData = await resp.json().catch(() => ({}));
          if (errData?.code !== 'CUSTOM_LOCAL_ONLY' && errData?.error) {
            setSubmitting(false);
            return setError(errData.error);
          }
        }
        if (resp.ok) {
          const data = await resp.json();
          if (data?.verifiedByServer) {
            finalOrder = {
              id: data.orderId,
              createdAt: new Date().toISOString(),
              buyerName: cleanName,
              phone: cleanPhone,
              address: cleanAddr,
              shippingName: shippingObj.name,
              shippingCost: data.shippingCost - data.shippingDiscount,
              insuranceFee: data.insurance,
              discountAmount: data.discountAmount,
              voucherCode: appliedVoucher?.code || '',
              paymentId: data.paymentId,
              paymentName: PAYMENT_METHODS.find((p) => p.id === paymentId)?.name || paymentId,
              paymentCode: data.paymentCode,
              subtotal: data.subtotal,
              total: data.total,
              status: data.status,
              verifiedByServer: true,
              trackingNumber: '',
              expiresAt: data.expiresAt,
              items: data.items.map((it) => ({
                ...it,
                price: it.unitPrice,
                image: items.find((c) => c.offerId === it.offerId)?.image || '',
              })),
            };
          }
        }
      } catch {
        // Mode lokal/offline dev tanpa server API — fallback aman ke validasi lokal
      }

      if (!finalOrder) {
        const orderId = 'PSK-' + generateRandomHex(4).toUpperCase();
        const paymentCode =
          paymentId === 'va'
            ? '8808' + String(Math.floor(1000000000 + Math.random() * 8999999999))
            : paymentId === 'qris'
              ? `QRIS-PSK-${generateRandomHex(5).toUpperCase()}`
              : null;
        finalOrder = {
          id: orderId,
          createdAt: new Date().toISOString(),
          buyerName: cleanName,
          phone: cleanPhone,
          address: cleanAddr,
          shippingName: shippingObj.name,
          shippingCost: shippingObj.cost - shippingDiscount,
          insuranceFee,
          discountAmount,
          voucherCode: appliedVoucher?.code || '',
          paymentId,
          paymentName: PAYMENT_METHODS.find((p) => p.id === paymentId)?.name || paymentId,
          paymentCode,
          subtotal,
          total: grandTotal,
          status: paymentId === 'cod' ? 'Diproses Penjual (COD)' : 'Menunggu Pembayaran',
          verifiedByServer: false,
          trackingNumber: '',
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          items: items.map((i) => ({ ...i, unitPrice: i.price, lineTotal: i.price * i.qty })),
        };
      }

      setCreatedOrder(finalOrder);
      onOrderCreated(finalOrder, items);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><ShieldCheck size={18} color="var(--accent)" /> Checkout Aman</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>

        <div className="modal-body">
          {createdOrder ? (
            <div>
              <div className="alert-box alert-ok">
                <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Pesanan {createdOrder.id} Berhasil Dibuat!</strong>
                  <div style={{ marginTop: 3 }}>
                    {createdOrder.verifiedByServer
                      ? 'Total harga diverifikasi server (/api/checkout).'
                      : 'Dibuat dengan proteksi lokal (sambungkan Vercel API / Supabase untuk verifikasi server live).'}
                  </div>
                </div>
              </div>

              {createdOrder.paymentCode && (
                <div className="alert-box alert-info" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 11.5 }}>Kode Pembayaran ({createdOrder.paymentId.toUpperCase()})</div>
                    <strong style={{ fontSize: 16, letterSpacing: 1 }}>{createdOrder.paymentCode}</strong>
                  </div>
                  <button
                    className="btn-outline btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdOrder.paymentCode).catch(() => {});
                      onNotify('Kode pembayaran disalin');
                    }}
                  >
                    <Copy size={13} /> Salin
                  </button>
                </div>
              )}

              <div className="spec-table" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                  <span>Status</span><strong>{createdOrder.status}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0' }}>
                  <span>Total Bayar</span><strong style={{ color: 'var(--accent)', fontSize: 17 }}>{formatRupiah(createdOrder.total)}</strong>
                </div>
              </div>

              <button className="btn-primary" style={{ width: '100%' }} onClick={onClose}>
                Selesai &amp; Lihat Pesanan
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="alert-box alert-error">
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} /> {error}
                </div>
              )}

              {addresses?.length > 0 && (
                <div className="form-group">
                  <label><MapPin size={13} /> Pilih Alamat Tersimpan</label>
                  <select
                    className="form-ctrl"
                    onChange={(e) => {
                      const picked = addresses.find((a) => a.id === e.target.value);
                      if (picked) {
                        setName(picked.label);
                        setPhone(picked.phone);
                        setAddress(picked.text);
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">— Pilih dari buku alamat —</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>{a.label} — {a.text.slice(0, 42)}...</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Nama Penerima</label>
                  <input className="form-ctrl" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Nomor WhatsApp</label>
                  <input className="form-ctrl" required maxLength={18} placeholder="0812xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label>Alamat Pengiriman Lengkap</label>
                <textarea className="form-ctrl" rows={2} required maxLength={360} value={address} onChange={(e) => setAddress(e.target.value)} />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 5, fontWeight: 500, cursor: 'pointer' }}>
                  <input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> Simpan ke buku alamat
                </label>
              </div>

              <div className="form-group">
                <label>Kurir Pengiriman</label>
                {SHIPPING_METHODS.map((m) => (
                  <div
                    key={m.id}
                    className={`radio-card ${shippingId === m.id ? 'active' : ''}`}
                    onClick={() => setShippingId(m.id)}
                  >
                    <div>
                      <strong style={{ fontSize: 13 }}>{m.name}</strong>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Estimasi {m.eta}</div>
                    </div>
                    <strong>{formatRupiah(m.cost)}</strong>
                  </div>
                ))}
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 12.5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={useInsurance} onChange={(e) => setUseInsurance(e.target.checked)} />
                  Tambah Asuransi Pengiriman (+{formatRupiah(INSURANCE_FEE)})
                </label>
              </div>

              <div className="form-group">
                <label><Ticket size={13} /> Kode Voucher</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-ctrl"
                    placeholder="Contoh: PASARHEMAT"
                    value={voucherCode}
                    maxLength={30}
                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  />
                </div>
                {voucherCode && !appliedVoucher && (
                  <div style={{ fontSize: 11.5, color: 'var(--danger)', marginTop: 4 }}>
                    Kode tidak valid atau belum memenuhi minimal belanja.
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Metode Pembayaran</label>
                {PAYMENT_METHODS.map((p) => (
                  <div
                    key={p.id}
                    className={`radio-card ${paymentId === p.id ? 'active' : ''}`}
                    onClick={() => setPaymentId(p.id)}
                  >
                    <div>
                      <strong style={{ fontSize: 13 }}>{p.name}</strong>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              {requiresPin && (
                <div className="form-group alert-box alert-warn" style={{ flexDirection: 'column' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                    <Lock size={14} /> Verifikasi 6 Digit PIN Keamanan (Order bernilai tinggi)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-ctrl"
                    placeholder="Masukkan 6 digit PIN akun"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              )}

              <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 13, marginBottom: 14, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>Subtotal Produk</span><span>{formatRupiah(subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>Ongkos Kirim</span><span>{formatRupiah(shippingObj.cost - shippingDiscount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>Asuransi</span><span>{formatRupiah(insuranceFee)}</span>
                </div>
                {discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, color: 'var(--accent)', fontWeight: 700 }}>
                    <span>Diskon Voucher</span><span>-{formatRupiah(discountAmount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 16, fontWeight: 800 }}>
                  <span>Total Bayar</span><span style={{ color: 'var(--accent)' }}>{formatRupiah(grandTotal)}</span>
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submitting}>
                {submitting ? 'Memverifikasi Transaksi...' : `Buat Pesanan (${formatRupiah(grandTotal)})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
