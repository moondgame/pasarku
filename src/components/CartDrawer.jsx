import React from 'react';
import { X, Store, Trash2, Sparkles, ShoppingBag } from 'lucide-react';
import { formatRupiah } from '../utils/format.js';
import { sanitizeImageUrl } from '../utils/security.js';
import { VOUCHERS } from '../data/products.js';

export default function CartDrawer({
  open,
  cart,
  onClose,
  onToggleItem,
  onToggleAll,
  onChangeQty,
  onRemoveItem,
  onApplyBestVoucher,
  onProceedCheckout,
}) {
  if (!open) return null;

  const grouped = cart.reduce((acc, item) => {
    const key = item.seller || 'Toko';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const selectedItems = cart.filter((c) => c.selected !== false);
  const selectedSubtotal = selectedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const allSelected = cart.length > 0 && selectedItems.length === cart.length;

  const bestVoucher = VOUCHERS
    .filter((v) => selectedSubtotal >= v.minSpend)
    .map((v) => ({
      ...v,
      est: v.type === 'percent' ? Math.min(v.maxDiscount, Math.round((selectedSubtotal * v.value) / 100)) : v.value,
    }))
    .sort((a, b) => b.est - a.est)[0];

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><ShoppingBag size={18} /> Keranjang ({cart.length})</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup keranjang"><X size={18} /></button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontWeight: 700, marginBottom: 6 }}>Keranjang masih kosong</p>
              <p style={{ fontSize: 13 }}>Pilih produk terbaik atau bandingkan harga antar toko dulu.</p>
            </div>
          ) : (
            <>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, marginBottom: 12, cursor: 'pointer' }}>
                <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
                Pilih semua ({cart.length} item)
              </label>

              {Object.entries(grouped).map(([seller, items]) => (
                <div key={seller} className="cart-group">
                  <div className="cart-group-head">
                    <Store size={14} color="var(--accent)" /> {seller}
                  </div>
                  {items.map((item) => (
                    <div key={item.cartKey} className="cart-item">
                      <input
                        type="checkbox"
                        checked={item.selected !== false}
                        onChange={() => onToggleItem(item.cartKey)}
                        style={{ marginTop: 4 }}
                      />
                      <img src={sanitizeImageUrl(item.image)} alt={item.name} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>{item.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: '2px 0' }}>
                          Varian: {item.variant} {item.maxStock ? `• Stok ${item.maxStock}` : ''}
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)', marginBottom: 6 }}>
                          {formatRupiah(item.price)}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div className="qty-ctrl">
                            <button onClick={() => onChangeQty(item.cartKey, -1)}>−</button>
                            <span>{item.qty}</span>
                            <button onClick={() => onChangeQty(item.cartKey, 1)}>+</button>
                          </div>
                          <button
                            className="icon-btn"
                            style={{ width: 30, height: 30 }}
                            onClick={() => onRemoveItem(item.cartKey)}
                            title="Hapus item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-foot">
            {bestVoucher && (
              <div className="alert-box alert-ok" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px' }}>
                <span style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={13} /> Hemat {formatRupiah(bestVoucher.est)} ({bestVoucher.code})
                </span>
                <button
                  className="btn-outline btn-sm"
                  style={{ padding: '4px 8px', fontSize: 11 }}
                  onClick={() => onApplyBestVoucher(bestVoucher.code)}
                >
                  Pakai
                </button>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Subtotal ({selectedItems.length} item)</span>
              <strong style={{ fontSize: 17, color: 'var(--accent)' }}>{formatRupiah(selectedSubtotal)}</strong>
            </div>
            <button
              className="btn-primary"
              style={{ width: '100%' }}
              disabled={selectedItems.length === 0}
              onClick={onProceedCheckout}
            >
              Checkout Sekarang ({selectedItems.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
