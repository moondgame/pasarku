import React from 'react';
import { X, Scale } from 'lucide-react';
import { formatRupiah } from '../utils/format.js';
import { sanitizeImageUrl } from '../utils/security.js';

export default function CompareModal({ open, products, onClose, onRemove, onOpenDetail }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><Scale size={18} color="var(--accent)" /> Bandingkan Produk ({products.length}/4)</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>
        <div className="modal-body" style={{ overflowX: 'auto' }}>
          {products.length === 0 ? (
            <div className="empty-state">Pilih tombol timbangan di kartu produk untuk membandingkan hingga 4 barang.</div>
          ) : (
            <table className="spec-table">
              <thead>
                <tr>
                  <th>Fitur</th>
                  {products.map((p) => (
                    <th key={p.id} style={{ minWidth: 160 }}>
                      <img src={sanitizeImageUrl(p.image)} alt={p.name} style={{ width: '100%', height: 95, objectFit: 'cover', borderRadius: 8, marginBottom: 6 }} />
                      <div style={{ fontSize: 12.5, color: 'var(--text)', marginBottom: 6 }}>{p.name}</div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="btn-primary btn-sm" onClick={() => { onClose(); onOpenDetail(p); }}>Lihat</button>
                        <button className="btn-outline btn-sm" onClick={() => onRemove(p.id)}>Hapus</button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Harga Termurah</th>
                  {products.map((p) => {
                    const low = Math.min(...p.offers.map((o) => o.price));
                    return <td key={p.id}><strong style={{ color: 'var(--accent)' }}>{formatRupiah(low)}</strong></td>;
                  })}
                </tr>
                <tr>
                  <th>Diskon</th>
                  {products.map((p) => <td key={p.id}>{p.discountPct ? `-${p.discountPct}%` : '-'}</td>)}
                </tr>
                <tr>
                  <th>Kondisi</th>
                  {products.map((p) => <td key={p.id}>{p.condition}</td>)}
                </tr>
                <tr>
                  <th>Garansi</th>
                  {products.map((p) => <td key={p.id}>{p.warranty || '-'}</td>)}
                </tr>
                <tr>
                  <th>Gratis Ongkir</th>
                  {products.map((p) => <td key={p.id}>{p.freeShipping ? 'Ya' : 'Tidak'}</td>)}
                </tr>
                <tr>
                  <th>COD</th>
                  {products.map((p) => <td key={p.id}>{p.cod ? 'Ya' : 'Tidak'}</td>)}
                </tr>
                <tr>
                  <th>Jumlah Toko</th>
                  {products.map((p) => <td key={p.id}>{p.offers.length} toko</td>)}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
