import { X, MapPin, Star, CheckCircle2, ShoppingCart } from 'lucide-react';
import { formatRupiah } from '../utils/format';

export default function DetailModal({ product, onClose, onAddToCart }) {
  if (!product) return null;
  const sortedOffers = [...product.offers].sort((a, b) => a.price - b.price);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Detail & Perbandingan Penjual</h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="detail-grid">
            <img src={product.image} alt={product.name} className="detail-img" />
            <div>
              <span className={`badge ${product.condition === 'Baru' ? 'badge-baru' : 'badge-bekas'}`}>
                {product.condition}
              </span>
              <h2 style={{ marginTop: 8, fontSize: '1.3rem' }}>{product.name}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 8 }}>
                {product.description}
              </p>

              <h4 style={{ marginTop: 18, fontSize: '0.92rem' }}>
                Pilih Penjual ({sortedOffers.length})
              </h4>
              <div className="seller-list">
                {sortedOffers.map((offer, idx) => (
                  <div key={offer.id} className={`seller-row ${idx === 0 ? 'best' : ''}`}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {offer.seller}
                        {idx === 0 && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                            <CheckCircle2 size={12} /> Termurah
                          </span>
                        )}
                      </div>
                      <div className="card-meta" style={{ marginTop: 2 }}>
                        <span><MapPin size={12} /> {offer.city}</span>
                        <span><Star size={12} className="star" fill="currentColor" /> {offer.rating}</span>
                        <span>{offer.sold} terjual</span>
                      </div>
                      <div style={{ fontWeight: 800, color: 'var(--primary)', marginTop: 4 }}>
                        {formatRupiah(offer.price)}
                      </div>
                    </div>
                    <button className="btn btn-primary" onClick={() => onAddToCart(product, offer)}>
                      <ShoppingCart size={15} />
                      Beli
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
