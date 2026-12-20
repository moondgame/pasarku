import React, { useState } from 'react';
import { X, Package, Printer, Download, CheckCircle2, RotateCcw, CreditCard } from 'lucide-react';
import { formatRupiah, formatDateTime, exportRowsToCsv } from '../utils/format.js';
import { maskPhone, sanitizeText } from '../utils/security.js';
import { ORDER_STATUS_TABS } from '../data/products.js';

const STEP_LIST = ['Menunggu Pembayaran', 'Diproses Penjual', 'Dikirim', 'Selesai'];

function stepIndex(status) {
  if (status === 'Menunggu Pembayaran') return 0;
  if (status.startsWith('Diproses')) return 1;
  if (status === 'Dikirim') return 2;
  if (status === 'Selesai') return 3;
  return -1;
}

export default function OrdersModal({
  open,
  orders,
  onClose,
  onPayOrder,
  onConfirmReceived,
  onRequestReturn,
  onCancelOrder,
  onNotify,
}) {
  const [tab, setTab] = useState('Semua');
  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState('');

  if (!open) return null;

  const filtered = orders.filter((o) => {
    if (tab === 'Semua') return true;
    if (tab === 'Diproses Penjual') return o.status.startsWith('Diproses');
    return o.status === tab;
  });

  const handleExportCsv = () => {
    exportRowsToCsv(
      'riwayat-pesanan-pasarku.csv',
      ['Order ID', 'Tanggal', 'Status', 'Metode Bayar', 'Total', 'Resi'],
      orders.map((o) => [o.id, o.createdAt, o.status, o.paymentName, o.total, o.trackingNumber || '-'])
    );
    onNotify('Riwayat pesanan diekspor aman ke CSV');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><Package size={18} /> Pesanan Saya ({orders.length})</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            {orders.length > 0 && (
              <button className="btn-outline btn-sm" onClick={handleExportCsv}>
                <Download size={13} /> CSV Aman
              </button>
            )}
            <button className="icon-btn" onClick={() => window.print()} title="Cetak invoice">
              <Printer size={16} />
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
          </div>
        </div>

        <div className="modal-body">
          <div className="tabs">
            {ORDER_STATUS_TABS.map((t) => (
              <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">Belum ada pesanan pada kategori ini.</div>
          ) : (
            filtered.map((ord) => {
              const sIdx = stepIndex(ord.status);
              return (
                <div key={ord.id} className="cart-group" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <div>
                      <strong>{ord.id}</strong>{' '}
                      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>• {formatDateTime(ord.createdAt)}</span>
                      {ord.verifiedByServer && <span className="tag tag-soft" style={{ marginLeft: 6 }}>Server Verified</span>}
                    </div>
                    <span className={`tag ${ord.status === 'Selesai' ? 'tag-green' : ord.status === 'Dibatalkan' ? 'tag-danger' : 'tag-warn'}`}>
                      {ord.status}
                    </span>
                  </div>

                  {sIdx >= 0 && (
                    <div className="timeline">
                      {STEP_LIST.map((label, idx) => (
                        <div key={label} className={`tl-step ${idx <= sIdx ? 'done' : ''}`}>
                          <div className="tl-dot" />
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
                    Penerima: {ord.buyerName} ({maskPhone(ord.phone)}) • Kurir: {ord.shippingName}
                    {ord.trackingNumber && <span> • Resi: <strong style={{ color: 'var(--text)' }}>{ord.trackingNumber}</strong></span>}
                  </div>

                  {ord.items.map((it, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
                      <span>{it.name} ({it.variant}) × {it.qty}</span>
                      <strong>{formatRupiah((it.unitPrice || it.price) * it.qty)}</strong>
                    </div>
                  ))}

                  {ord.returnNote && (
                    <div className="alert-box alert-warn" style={{ marginTop: 8, marginBottom: 4 }}>
                      Alasan Retur: {ord.returnNote}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total: </span>
                      <strong style={{ fontSize: 15.5, color: 'var(--accent)' }}>{formatRupiah(ord.total)}</strong>
                    </div>
                    <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                      {ord.status === 'Menunggu Pembayaran' && (
                        <>
                          <button className="btn-primary btn-sm" onClick={() => onPayOrder(ord.id)}>
                            <CreditCard size={13} /> Konfirmasi Bayar
                          </button>
                          <button className="btn-danger btn-sm" onClick={() => onCancelOrder(ord.id)}>
                            Batalkan
                          </button>
                        </>
                      )}
                      {ord.status === 'Dikirim' && (
                        <button className="btn-primary btn-sm" onClick={() => onConfirmReceived(ord.id)}>
                          <CheckCircle2 size={13} /> Terima Barang
                        </button>
                      )}
                      {ord.status === 'Selesai' && (
                        <button className="btn-outline btn-sm" onClick={() => setReturnTarget(ord.id)}>
                          <RotateCcw size={13} /> Ajukan Retur
                        </button>
                      )}
                    </div>
                  </div>

                  {returnTarget === ord.id && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        className="form-ctrl"
                        style={{ flex: 1 }}
                        placeholder="Jelaskan kendala barang / alasan retur..."
                        value={returnReason}
                        maxLength={200}
                        onChange={(e) => setReturnReason(e.target.value)}
                      />
                      <button
                        className="btn-danger btn-sm"
                        onClick={() => {
                          const clean = sanitizeText(returnReason, 200);
                          if (clean.length < 5) return onNotify('Tuliskan alasan retur minimal 5 karakter');
                          onRequestReturn(ord.id, clean);
                          setReturnReason('');
                          setReturnTarget(null);
                        }}
                      >
                        Kirim Retur
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
