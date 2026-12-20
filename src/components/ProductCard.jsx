import React from 'react';
import { Heart, MapPin, ShieldCheck, Star, Scale, ShoppingCart } from 'lucide-react';
import { formatRupiah } from '../utils/format.js';
import { sanitizeImageUrl } from '../utils/security.js';

export default function ProductCard({
  product,
  isWished,
  isCompared,
  onToggleWishlist,
  onToggleCompare,
  onOpenDetail,
  onQuickAdd,
  showFlashProgress,
}) {
  const sortedOffers = [...product.offers].sort((a, b) => a.price - b.price);
  const cheapest = sortedOffers[0];
  const avgRating = (
    product.offers.reduce((sum, o) => sum + Number(o.rating || 5), 0) / product.offers.length
  ).toFixed(1);
  const totalSold = product.offers.reduce((sum, o) => sum + Number(o.sold || 0), 0);
  const stockTotal = product.offers.reduce((sum, o) => sum + Number(o.stock || 0), 0);
  const flashPct = product.flashStockTotal
    ? Math.min(100, Math.round((product.flashStockSold / product.flashStockTotal) * 100))
    : 0;
  const safeImg = sanitizeImageUrl(product.image);

  return (
    <article className="card">
      <div className="card-img-wrap" onClick={() => onOpenDetail(product)}>
        <img src={safeImg} alt={product.name} loading="lazy" />
        <div className="card-badges-tl">
          {product.mall && (
            <span className="tag tag-green"><ShieldCheck size={10} /> Mall</span>
          )}
          {product.discountPct > 0 && (
            <span className="tag tag-orange">-{product.discountPct}%</span>
          )}
          <span className="tag tag-dark">{product.condition}</span>
          {product.offers.length > 1 && (
            <span className="tag tag-green">{product.offers.length} Toko</span>
          )}
        </div>
        <div className="card-actions-tr">
          <button
            className={`card-round-btn ${isWished ? 'active' : ''}`}
            onClick={(e) => { e.stopPropagation(); onToggleWishlist(product.id); }}
            title="Simpan ke wishlist"
            aria-label="Wishlist"
          >
            <Heart size={15} fill={isWished ? '#EE4D2D' : 'none'} />
          </button>
          <button
            className={`card-round-btn ${isCompared ? 'compare-on' : ''}`}
            onClick={(e) => { e.stopPropagation(); onToggleCompare(product.id); }}
            title="Bandingkan spesifikasi produk"
            aria-label="Bandingkan"
          >
            <Scale size={14} />
          </button>
        </div>
      </div>

      <div className="card-body">
        <h3 className="card-title" onClick={() => onOpenDetail(product)}>{product.name}</h3>
        <div className="card-price-row">
          <span className="card-price">{formatRupiah(cheapest.price)}</span>
          {product.originalPrice > cheapest.price && (
            <span className="card-strike">{formatRupiah(product.originalPrice)}</span>
          )}
        </div>

        <div className="card-perks">
          {product.freeShipping && <span className="tag tag-soft">Gratis Ongkir</span>}
          {product.cod && <span className="tag tag-warn">COD</span>}
          {stockTotal <= 2 && stockTotal > 0 && <span className="tag tag-danger">Sisa {stockTotal}</span>}
          {stockTotal === 0 && <span className="tag tag-dark">Habis</span>}
        </div>

        {showFlashProgress && product.flashStockTotal && (
          <div className="stock-bar">
            <div className="stock-bar-fill" style={{ width: `${flashPct}%` }} />
            <div className="stock-bar-text">
              {flashPct >= 80 ? 'HAMPIR HABIS!' : `Terjual ${product.flashStockSold}/${product.flashStockTotal}`}
            </div>
          </div>
        )}

        <div className="card-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <Star size={12} fill="#F59E0B" color="#F59E0B" /> {avgRating} • {totalSold} terjual
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={11} /> {cheapest.city}
          </span>
        </div>

        <div className="card-footer-btns">
          <button className="btn-outline btn-sm" style={{ flex: 1 }} onClick={() => onOpenDetail(product)}>
            {product.offers.length > 1 ? 'Bandingkan Toko' : 'Detail'}
          </button>
          <button
            className="btn-primary btn-sm"
            disabled={stockTotal === 0}
            onClick={() => onQuickAdd(product, cheapest)}
          >
            <ShoppingCart size={13} /> {stockTotal === 0 ? 'Habis' : '+'}
          </button>
        </div>
      </div>
    </article>
  );
}
