import { Heart, MapPin, Star, Store } from 'lucide-react';
import { formatRupiah } from '../utils/format';

export default function ProductCard({ product, isWishlisted, onToggleWishlist, onOpenDetail, onQuickAdd }) {
  const sortedOffers = [...product.offers].sort((a, b) => a.price - b.price);
  const bestOffer = sortedOffers[0];
  const sellerCount = product.offers.length;

  return (
    <article className="card">
      <div className="card-media" onClick={() => onOpenDetail(product)}>
        <img src={product.image} alt={product.name} loading="lazy" />
        <div className="card-badges">
          <span className={`badge ${product.condition === 'Baru' ? 'badge-baru' : 'badge-bekas'}`}>
            {product.condition}
          </span>
          {sellerCount > 1 && (
            <span className="badge badge-sellers">
              {sellerCount} penjual
            </span>
          )}
        </div>
        <button
          className={`wish-btn ${isWishlisted ? 'active' : ''}`}
          aria-label="Simpan ke wishlist"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
        >
          <Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="card-body">
        <h3 className="card-title" onClick={() => onOpenDetail(product)}>
          {product.name}
        </h3>

        <div>
          <div className="card-price-label">
            {sellerCount > 1 ? 'Mulai dari' : 'Harga terbaik'}
          </div>
          <div className="card-price">{formatRupiah(bestOffer.price)}</div>
        </div>

        <div className="card-meta">
          <span>
            <Star size={13} className="star" fill="currentColor" />
            {bestOffer.rating}
          </span>
          <span>•</span>
          <span>
            <MapPin size={13} />
            {bestOffer.city}
          </span>
        </div>

        <div className="card-meta">
          <span>
            <Store size={13} />
            {bestOffer.seller}
          </span>
          <span>•</span>
          <span>{bestOffer.sold} terjual</span>
        </div>

        <div className="card-actions">
          <button className="btn btn-outline" onClick={() => onOpenDetail(product)}>
            {sellerCount > 1 ? 'Bandingkan' : 'Detail'}
          </button>
          <button className="btn btn-primary" onClick={() => onQuickAdd(product, bestOffer)}>
            + Beli
          </button>
        </div>
      </div>
    </article>
  );
}
