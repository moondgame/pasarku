import React from 'react';
import {
  Search, ShoppingCart, Heart, User, ShoppingBag, Package,
  MessageCircle, ShieldCheck, Store, Moon, Sun, Bell, LayoutDashboard, X,
} from 'lucide-react';

export default function Navbar({
  searchQuery,
  setSearchQuery,
  wishlistCount,
  ordersCount,
  cartCount,
  unreadNotif,
  unreadChat,
  user,
  darkMode,
  onToggleDark,
  onResetHome,
  onOpenSeller,
  onOpenLegal,
  onOpenChat,
  onOpenWishlist,
  onOpenOrders,
  onOpenCart,
  onOpenAuth,
  onOpenNotif,
}) {
  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> Dilindungi HTTPS/HSTS, CSP &amp; Garansi Pembeli 100%
          </span>
          <div className="topbar-links">
            <button className="topbar-link" onClick={onOpenSeller}>
              <Store size={13} /> Seller Center
            </button>
            <button className="topbar-link" onClick={() => onOpenLegal('Keamanan & Pelaporan Celah')}>
              Keamanan
            </button>
            <button className="topbar-link" onClick={onOpenChat}>
              <MessageCircle size={13} /> Bantuan {unreadChat > 0 ? `(${unreadChat})` : ''}
            </button>
          </div>
        </div>
      </div>

      <header className="navbar">
        <div className="navbar-inner">
          <button className="logo" onClick={onResetHome} aria-label="Beranda Pasarku">
            <span className="logo-badge"><ShoppingBag size={18} /></span>
            Pasarku
          </button>

          <div className="search-wrap" role="search">
            <input
              type="text"
              placeholder="Cari produk, merek, SKU, atau nama toko..."
              value={searchQuery}
              maxLength={100}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari produk"
            />
            {searchQuery && (
              <button className="search-clear" onClick={() => setSearchQuery('')} aria-label="Hapus pencarian">
                <X size={15} />
              </button>
            )}
            <button className="search-btn" aria-label="Tombol cari">
              <Search size={15} /> Cari
            </button>
          </div>

          <div className="nav-actions">
            <button className="icon-btn" title="Notifikasi" onClick={onOpenNotif}>
              <Bell size={18} />
              {unreadNotif > 0 && <span className="badge-count">{unreadNotif}</span>}
            </button>
            <button className="icon-btn" title={darkMode ? 'Mode Terang' : 'Mode Gelap'} onClick={onToggleDark}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-btn" title="Wishlist" onClick={onOpenWishlist}>
              <Heart size={18} />
              {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
            </button>
            <button className="icon-btn" title="Pesanan Saya" onClick={onOpenOrders}>
              <Package size={18} />
              {ordersCount > 0 && <span className="badge-count">{ordersCount}</span>}
            </button>
            <button className="icon-btn" title="Keranjang" onClick={onOpenCart}>
              <ShoppingCart size={18} />
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </button>
            <button className="btn-outline btn-sm" onClick={onOpenSeller} title="Dashboard Penjual & Keamanan">
              <LayoutDashboard size={14} /> Toko
            </button>
            <button className="btn-primary btn-sm" onClick={onOpenAuth}>
              <User size={14} /> {user ? user.name.split(' ')[0] : 'Masuk'}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
