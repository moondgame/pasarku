import React from 'react';

export default function ProductSkeleton({ count = 4 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Memuat produk">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton-shimmer skeleton-media" />
          <div className="skeleton-body">
            <div className="skeleton-shimmer skeleton-line skeleton-line-lg" />
            <div className="skeleton-shimmer skeleton-line skeleton-line-md" />
            <div className="skeleton-shimmer skeleton-line skeleton-price" />
            <div className="skeleton-row">
              <div className="skeleton-shimmer skeleton-chip" />
              <div className="skeleton-shimmer skeleton-chip" />
            </div>
            <div className="skeleton-shimmer skeleton-btn" />
          </div>
        </div>
      ))}
    </div>
  );
}
