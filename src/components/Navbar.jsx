import { Search, Plus, ShoppingCart, Heart, User, ShoppingBag } from 'lucide-react';

export default function Navbar({
  search,
  onSearchChange,
  cartCount,
  wishlistCount,
  user,
  onOpenCart,
  onOpenWishlist,
  onOpenSell,
  onOpenAuth,
  onReset,
}) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand" onClick={onReset}>
          <ShoppingBag size={26} />
          <div>pasar<span>ku</span></div>
        </div>

        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Cari barang, merek, atau nama penjual..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="nav-actions">
          <button className="btn btn-primary" onClick={onOpenSell}>
            <Plus size={18} />
            Jual
          </button>

          <button className="btn-icon" title="Wishlist" onClick={onOpenWishlist}>
            <Heart size={19} />
            {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
          </button>

          <button className="btn-icon" title="Keranjang" onClick={onOpenCart}>
            <ShoppingCart size={19} />
            {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
          </button>

          <button className="btn btn-outline" onClick={onOpenAuth}>
            <User size={18} />
            {user ? user.name : 'Masuk'}
          </button>
        </div>
      </div>
    </header>
  );
}
