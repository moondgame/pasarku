import React, { useState, useEffect } from 'react';
import {
  X, Star, ShieldCheck, Share2, Flag, MessageCircle, ShoppingCart,
} from 'lucide-react';
import { formatRupiah } from '../utils/format.js';
import { sanitizeImageUrl, sanitizeText } from '../utils/security.js';

export default function DetailModal({
  product,
  onClose,
  onAddToCart,
  onAddReview,
  onOpenChatSeller,
  onReportProduct,
  onNotify,
  user,
}) {
  const [selectedVariant, setSelectedVariant] = useState(product?.variants?.[0] || 'Standar');
  const [activeTab, setActiveTab] = useState('offers');
  const [ratingFilter, setRatingFilter] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Harga atau deskripsi tidak sesuai');

  useEffect(() => {
    setSelectedVariant(product?.variants?.[0] || 'Standar');
    setActiveTab('offers');
    setRatingFilter(0);
    setShowReport(false);
  }, [product?.id]);

  if (!product) return null;

  const sortedOffers = [...product.offers].sort((a, b) => a.price - b.price);
  const cheapest = sortedOffers[0];
  const mostExpensive = sortedOffers[sortedOffers.length - 1];
  const savingDiff = mostExpensive.price - cheapest.price;
  const reviews = product.reviews || [];
  const filteredReviews = ratingFilter === 0 ? reviews : reviews.filter((r) => r.rating === ratingFilter);

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?produk=${encodeURIComponent(product.id)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    onNotify('Tautan produk disalin ke clipboard');
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    const clean = sanitizeText(reviewText, 400);
    if (clean.length < 5) {
      onNotify('Tulis ulasan minimal 5 karakter');
      return;
    }
    onAddReview(product.id, {
      id: 'rev-' + Date.now(),
      user: user ? user.name : 'Pembeli Terverifikasi',
      rating: reviewRating,
      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      text: clean,
    });
    setReviewText('');
    onNotify('Ulasan kamu berhasil dikirim!');
  };

  const handleSendReport = (e) => {
    e.preventDefault();
    onReportProduct(product, sanitizeText(reportReason, 160));
    setShowReport(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Detail Produk &amp; Perbandingan Harga</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="icon-btn" title="Salin tautan" onClick={handleCopyLink}>
              <Share2 size={16} />
            </button>
            <button className="icon-btn" title="Laporkan produk" onClick={() => setShowReport(!showReport)}>
              <Flag size={16} />
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Tutup">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {showReport && (
            <form className="alert-box alert-warn" style={{ flexDirection: 'column' }} onSubmit={handleSendReport}>
              <strong>Laporkan Produk Mencurigakan</strong>
              <select className="form-ctrl" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                <option>Harga atau deskripsi tidak sesuai</option>
                <option>Indikasi penipuan atau phishing</option>
                <option>Barang palsu atau melanggar hak cipta</option>
                <option>Konten tidak pantas</option>
              </select>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-danger btn-sm">Kirim Laporan</button>
                <button type="button" className="btn-outline btn-sm" onClick={() => setShowReport(false)}>Batal</button>
              </div>
            </form>
          )}

          <div className="detail-grid">
            <div>
              <img className="detail-img" src={sanitizeImageUrl(product.image)} alt={product.name} />
              <div className="alert-box alert-ok" style={{ marginTop: 12 }}>
                <ShieldCheck size={17} style={{ flexShrink: 0 }} />
                <span>{product.warranty || 'Garansi Pembeli 100%'} • Dana aman di rekening bersama Pasarku.</span>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="tag tag-soft">{product.category}</span>
                <span className="tag tag-dark">{product.condition}</span>
                {product.sku && <span className="tag tag-info">SKU: {product.sku}</span>}
              </div>
              <h2 style={{ fontSize: 19, lineHeight: 1.3, marginBottom: 8 }}>{product.name}</h2>
              <div className="card-price-row" style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 23, fontWeight: 800, color: 'var(--accent)' }}>
                  {formatRupiah(cheapest.price)}
                </span>
                {product.originalPrice > cheapest.price && (
                  <span className="card-strike" style={{ fontSize: 13 }}>
                    {formatRupiah(product.originalPrice)}
                  </span>
                )}
              </div>
              {savingDiff > 0 && (
                <div style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 700, marginBottom: 10 }}>
                  Hemat {formatRupiah(savingDiff)} dibanding harga toko tertinggi!
                </div>
              )}

              <div className="form-group">
                <label>Pilih Varian</label>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                  {(product.variants || ['Standar']).map((v) => (
                    <button
                      key={v}
                      className={`pill ${selectedVariant === v ? 'active' : ''}`}
                      onClick={() => setSelectedVariant(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 8 }}>{product.description}</p>
            </div>
          </div>

          <div className="tabs" style={{ marginTop: 18 }}>
            <button className={`tab-btn ${activeTab === 'offers' ? 'active' : ''}`} onClick={() => setActiveTab('offers')}>
              Bandingkan Toko ({sortedOffers.length})
            </button>
            <button className={`tab-btn ${activeTab === 'specs' ? 'active' : ''}`} onClick={() => setActiveTab('specs')}>
              Spesifikasi
            </button>
            <button className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>
              Ulasan ({reviews.length})
            </button>
          </div>

          {activeTab === 'offers' && (
            <div>
              {sortedOffers.map((offer, idx) => (
                <div key={offer.id} className={`offer-row ${idx === 0 ? 'cheapest' : ''}`}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14 }}>{offer.seller}</strong>
                      <span className="tag tag-soft">{offer.badge || 'Star'}</span>
                      {idx === 0 && <span className="tag tag-green">Termurah</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                      {offer.city} • Rating {offer.rating} • {offer.sold} terjual • Stok {offer.stock}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <strong style={{ fontSize: 15, color: 'var(--accent)' }}>{formatRupiah(offer.price)}</strong>
                    <button
                      className="btn-outline btn-sm"
                      title="Chat toko ini"
                      onClick={() => onOpenChatSeller(offer.seller)}
                    >
                      <MessageCircle size={13} />
                    </button>
                    <button
                      className="btn-primary btn-sm"
                      disabled={offer.stock <= 0}
                      onClick={() => onAddToCart(product, offer, selectedVariant)}
                    >
                      <ShoppingCart size={13} /> {offer.stock <= 0 ? 'Habis' : '+ Keranjang'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'specs' && (
            <table className="spec-table">
              <tbody>
                <tr><th>Kategori</th><td>{product.category}</td></tr>
                <tr><th>Kondisi</th><td>{product.condition}</td></tr>
                <tr><th>Berat Paket</th><td>{product.weightGram ? `${product.weightGram} gram` : 'Standar'}</td></tr>
                <tr><th>Garansi</th><td>{product.warranty || 'Garansi Pembeli'}</td></tr>
                {Object.entries(product.specs || {}).map(([k, v]) => (
                  <tr key={k}><th>{k}</th><td>{v}</td></tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'reviews' && (
            <div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {[0, 5, 4, 3, 2, 1].map((s) => (
                  <button
                    key={s}
                    className={`pill ${ratingFilter === s ? 'active' : ''}`}
                    onClick={() => setRatingFilter(s)}
                  >
                    {s === 0 ? 'Semua' : `${s} ★`}
                  </button>
                ))}
              </div>
              {filteredReviews.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>Belum ada ulasan pada filter ini.</p>
              ) : (
                filteredReviews.map((rev) => (
                  <div key={rev.id} style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                      <strong>{rev.user}</strong>
                      <span style={{ color: 'var(--text-muted)' }}>{rev.date}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 2, margin: '4px 0' }}>
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} size={12} fill="#F59E0B" color="#F59E0B" />
                      ))}
                    </div>
                    <p style={{ fontSize: 13 }}>{rev.text}</p>
                  </div>
                ))
              )}

              <form onSubmit={handleSubmitReview} style={{ marginTop: 14, background: 'var(--surface-2)', padding: 12, borderRadius: 12 }}>
                <div className="form-row" style={{ marginBottom: 8 }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>Rating</label>
                    <select className="form-ctrl" value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Bintang</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Tulis Ulasan</label>
                  <textarea
                    className="form-ctrl"
                    rows={2}
                    maxLength={400}
                    placeholder="Bagikan pengalamanmu tentang kualitas produk ini..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary btn-sm">Kirim Ulasan</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
