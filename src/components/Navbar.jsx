import React from 'react';
import { motion } from 'motion/react';
import {
  Search, ShoppingCart, Heart, User, ShoppingBag, Package,
  MessageCircle, ShieldCheck, Store, Moon, Sun, Bell, LayoutDashboard, X,
} from 'lucide-react';
import { MATERIAL_PALETTES } from '../data/themes.js';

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
  palette = 'pandan',
  onChangePalette,
  scrollProgress = 0,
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
            {onChangePalette && (
              <div className="palette-switcher" role="group" aria-label="Pilih tema warna Material You">
                {MATERIAL_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`palette-dot ${palette === p.id ? 'active' : ''}`}
                    style={{ background: p.swatch }}
                    title={`Tema ${p.label}`}
                    aria-label={`Tema warna ${p.label}`}
                    aria-pressed={palette === p.id}
                    onClick={() => onChangePalette(p.id)}
                  >
                    {palette === p.id && (
                      <motion.span
                        layoutId="active-palette-ring"
                        className="palette-dot-ring"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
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
          <motion.button whileTap={{ scale: 0.96 }} className="logo" onClick={onResetHome} aria-label="Beranda Pasarku">
            <span className="logo-badge"><ShoppingBag size={18} /></span>
            <span>Pasarku</span>
          </motion.button>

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
            <motion.button whileTap={{ scale: 0.95 }} className="search-btn" aria-label="Tombol cari">
              <Search size={15} /> Cari
            </motion.button>
          </div>

          <div className="nav-actions">
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title="Notifikasi" onClick={onOpenNotif}>
              <Bell size={18} />
              {unreadNotif > 0 && <span className="badge-count">{unreadNotif}</span>}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title="Wishlist" onClick={onOpenWishlist}>
              <Heart size={18} />
              {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title="Pesanan Saya" onClick={onOpenOrders}>
              <Package size={18} />
              {ordersCount > 0 && <span className="badge-count">{ordersCount}</span>}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title="Keranjang" onClick={onOpenCart}>
              <ShoppingCart size={18} />
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.55 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                  className="badge-count"
                >
                  {cartCount}
                </motion.span>
              )}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title="Dashboard Penjual" onClick={onOpenSeller}>
              <LayoutDashboard size={18} />
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title={darkMode ? 'Mode Terang' : 'Mode Gelap'} onClick={onToggleDark}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} className="icon-btn" title={user ? user.name : 'Masuk / Akun'} onClick={onOpenAuth}>
              <User size={18} />
            </motion.button>
          </div>
        </div>
        <div
          className="scroll-progress-bar"
          style={{ transform: `scaleX(${scrollProgress})` }}
          aria-hidden="true"
        />
      </header>
    </>
  );
}
