import React, { useState } from 'react';
import {
  X, LayoutDashboard, Plus, Trash2, Edit3, ShieldAlert, Download, Truck,
} from 'lucide-react';
import { formatRupiah, formatDateTime } from '../utils/format.js';
import { sanitizeText, sanitizeImageUrl } from '../utils/security.js';
import { CATEGORIES, LOCATIONS } from '../data/products.js';

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'Elektronik',
  condition: 'Baru',
  seller: '',
  city: 'Jakarta',
  price: '',
  originalPrice: '',
  stock: '5',
  image: '',
  warranty: 'Garansi Toko 7 Hari',
  description: '',
  freeShipping: true,
  cod: true,
};

export default function SellerDashboardModal({
  open,
  products,
  orders,
  auditLogs,
  onClose,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onExportAudit,
  onNotify,
}) {
  const [tab, setTab] = useState('overview');
  const [form, setForm] = useState(EMPTY_FORM);
  const [resiMap, setResiMap] = useState({});

  if (!open) return null;

  const totalRevenue = orders
    .filter((o) => o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const activeOrders = orders.filter((o) => !['Selesai', 'Dibatalkan'].includes(o.status)).length;
  const totalStock = products.reduce(
    (sum, p) => sum + p.offers.reduce((s, o) => s + Number(o.stock || 0), 0),
    0
  );

  const catCounts = CATEGORIES.filter((c) => c !== 'Semua').map((cat) => ({
    cat,
    count: products.filter((p) => p.category === cat).length,
  }));
  const maxCat = Math.max(1, ...catCounts.map((c) => c.count));

  const handleEdit = (product) => {
    const cheapest = [...product.offers].sort((a, b) => a.price - b.price)[0];
    setForm({
      id: product.id,
      name: product.name,
      category: product.category,
      condition: product.condition,
      seller: cheapest.seller,
      city: cheapest.city,
      price: String(cheapest.price),
      originalPrice: String(product.originalPrice || cheapest.price),
      stock: String(cheapest.stock || 1),
      image: product.image,
      warranty: product.warranty || 'Garansi Toko 7 Hari',
      description: product.description,
      freeShipping: Boolean(product.freeShipping),
      cod: Boolean(product.cod),
    });
    setTab('form');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = sanitizeText(form.name, 120);
    const seller = sanitizeText(form.seller, 50);
    const price = Number(form.price);
    const originalPrice = Number(form.originalPrice || price);
    const stock = Number(form.stock);
    const safeImg = sanitizeImageUrl(
      form.image,
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'
    );

    if (name.length < 3 || seller.length < 2) return onNotify('Nama produk dan toko wajib diisi.');
    if (!Number.isFinite(price) || price < 1000 || price > 1000000000) return onNotify('Harga tidak valid.');
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000) return onNotify('Stok harus 0–10.000.');

    const discountPct = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

    onSaveProduct({
      id: form.id || 'prd-' + Date.now(),
      sku: 'SKU-' + String(Date.now()).slice(-6),
      name,
      category: form.category,
      condition: form.condition,
      originalPrice: Math.max(price, originalPrice),
      discountPct,
      freeShipping: form.freeShipping,
      cod: form.cod,
      mall: false,
      isFlashSale: discountPct >= 20,
      warranty: sanitizeText(form.warranty, 60) || 'Garansi Toko 7 Hari',
      variants: ['Standar'],
      image: safeImg,
      description: sanitizeText(form.description, 1000) || 'Produk berkualitas siap kirim.',
      specs: { Penjual: seller, Kota: form.city, Kondisi: form.condition },
      offers: [
        {
          id: 'off-' + Date.now(),
          seller,
          city: form.city,
          price,
          stock,
          rating: 5.0,
          sold: 0,
          badge: 'Star',
        },
      ],
      reviews: [],
    }, Boolean(form.id));

    setForm(EMPTY_FORM);
    setTab('products');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><LayoutDashboard size={18} color="var(--accent)" /> Seller Center &amp; Keamanan</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>

        <div className="modal-body">
          <div className="tabs">
            <button className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Ringkasan</button>
            <button className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>Produk ({products.length})</button>
            <button className={`tab-btn ${tab === 'form' ? 'active' : ''}`} onClick={() => { setForm(EMPTY_FORM); setTab('form'); }}>
              <Plus size={13} /> Jual / Edit
            </button>
            <button className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Pesanan ({orders.length})</button>
            <button className={`tab-btn ${tab === 'security' ? 'active' : ''}`} onClick={() => setTab('security')}>
              <ShieldAlert size={13} /> Audit Log ({auditLogs.length})
            </button>
          </div>

          {tab === 'overview' && (
            <div>
              <div className="stats-grid">
                <div className="stat-card"><span>Total Omzet</span><strong>{formatRupiah(totalRevenue)}</strong></div>
                <div className="stat-card"><span>Pesanan Aktif</span><strong>{activeOrders}</strong></div>
                <div className="stat-card"><span>Katalog Produk</span><strong>{products.length}</strong></div>
                <div className="stat-card"><span>Total Stok</span><strong>{totalStock}</strong></div>
              </div>
              <div className="cart-group" style={{ padding: 14 }}>
                <strong style={{ fontSize: 13.5, display: 'block', marginBottom: 10 }}>Sebaran Produk per Kategori</strong>
                {catCounts.map((c) => (
                  <div key={c.cat} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, fontSize: 12.5 }}>
                    <span style={{ width: 90 }}>{c.cat}</span>
                    <div style={{ flex: 1, height: 10, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ width: `${(c.count / maxCat) * 100}%`, height: '100%', background: 'var(--accent)' }} />
                    </div>
                    <strong style={{ width: 24, textAlign: 'right' }}>{c.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div>
              {products.map((p) => {
                const cheapest = [...p.offers].sort((a, b) => a.price - b.price)[0];
                return (
                  <div key={p.id} className="offer-row">
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{p.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {p.category} • {cheapest.seller} • {formatRupiah(cheapest.price)} • Stok {cheapest.stock}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-outline btn-sm" onClick={() => handleEdit(p)}><Edit3 size={13} /> Edit</button>
                      <button className="btn-danger btn-sm" onClick={() => onDeleteProduct(p.id)}><Trash2 size={13} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'form' && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nama Produk</label>
                <input className="form-ctrl" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Kategori</label>
                  <select className="form-ctrl" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.filter((c) => c !== 'Semua').map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Kondisi</label>
                  <select className="form-ctrl" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                    <option>Baru</option>
                    <option>Bekas</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Nama Toko</label>
                  <input className="form-ctrl" required maxLength={50} value={form.seller} onChange={(e) => setForm({ ...form, seller: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Kota Asal</label>
                  <select className="form-ctrl" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                    {LOCATIONS.filter((l) => l !== 'Semua Lokasi').map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Harga Jual (Rp)</label>
                  <input type="number" className="form-ctrl" required min={1000} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Harga Coret / Awal (Rp)</label>
                  <input type="number" className="form-ctrl" min={0} value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Stok Tersedia</label>
                  <input type="number" className="form-ctrl" required min={0} max={10000} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Garansi</label>
                  <input className="form-ctrl" maxLength={60} value={form.warranty} onChange={(e) => setForm({ ...form, warranty: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>URL Gambar (wajib HTTPS)</label>
                <input className="form-ctrl" placeholder="https://images.unsplash.com/..." value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Deskripsi</label>
                <textarea className="form-ctrl" rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 16, marginBottom: 14, fontSize: 13 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input type="checkbox" checked={form.freeShipping} onChange={(e) => setForm({ ...form, freeShipping: e.target.checked })} /> Gratis Ongkir
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input type="checkbox" checked={form.cod} onChange={(e) => setForm({ ...form, cod: e.target.checked })} /> Bisa COD
                </label>
              </div>
              <button type="submit" className="btn-primary">{form.id ? 'Simpan Perubahan' : 'Pasang Iklan Sekarang'}</button>
            </form>
          )}

          {tab === 'orders' && (
            <div>
              {orders.length === 0 ? (
                <div className="empty-state">Belum ada pesanan masuk.</div>
              ) : (
                orders.map((ord) => (
                  <div key={ord.id} className="offer-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <strong>{ord.id} — {ord.buyerName} ({formatRupiah(ord.total)})</strong>
                      <span className="tag tag-warn">{ord.status}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                      <input
                        className="form-ctrl"
                        style={{ flex: 1, minWidth: 160 }}
                        placeholder="Masukkan no. resi pengiriman"
                        value={resiMap[ord.id] ?? ord.trackingNumber ?? ''}
                        maxLength={40}
                        onChange={(e) => setResiMap({ ...resiMap, [ord.id]: e.target.value })}
                      />
                      <button
                        className="btn-outline btn-sm"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Diproses Penjual', resiMap[ord.id] || ord.trackingNumber)}
                      >
                        Proses
                      </button>
                      <button
                        className="btn-primary btn-sm"
                        onClick={() => onUpdateOrderStatus(ord.id, 'Dikirim', sanitizeText(resiMap[ord.id] || ord.trackingNumber || 'JNE' + Date.now().toString().slice(-8), 40))}
                      >
                        <Truck size={13} /> Kirim
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'security' && (
            <div>
              <div className="alert-box alert-info" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Semua event login, perubahan produk, dan anomali integritas dicatat otomatis.</span>
                <button className="btn-outline btn-sm" onClick={onExportAudit}>
                  <Download size={13} /> Unduh Log JSON
                </button>
              </div>
              {auditLogs.length === 0 ? (
                <div className="empty-state">Belum ada log keamanan.</div>
              ) : (
                auditLogs.slice(0, 40).map((log) => (
                  <div key={log.id} style={{ borderBottom: '1px solid var(--border)', padding: '8px 0', fontSize: 12.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong style={{ color: log.severity === 'danger' ? 'var(--danger)' : log.severity === 'warn' ? 'var(--warn)' : 'var(--text)' }}>
                        {log.event}
                      </strong>
                      <span style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>{formatDateTime(log.time)}</span>
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>{log.detail}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
