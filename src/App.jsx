import { useState, useMemo, useEffect } from 'react';
import { Sparkles, X, Trash2, ShoppingBag, Heart } from 'lucide-react';
import { INITIAL_PRODUCTS, CATEGORIES, LOCATIONS } from './data/products';
import { formatRupiah } from './utils/format';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import DetailModal from './components/DetailModal';
import Footer from './components/Footer';

export default function App() {
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('pasarku_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('pasarku_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem('pasarku_wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('pasarku_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [condition, setCondition] = useState('Semua');
  const [location, setLocation] = useState('Semua Lokasi');
  const [sortBy, setSortBy] = useState('popular');
  const [maxPrice, setMaxPrice] = useState(20000000);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);
  const [showSell, setShowSell] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [toast, setToast] = useState('');

  const [authName, setAuthName] = useState('');
  const [sellForm, setSellForm] = useState({
    name: '',
    category: 'Elektronik',
    condition: 'Baru',
    price: '',
    city: 'Jakarta',
    seller: '',
    image: '',
    description: '',
  });

  useEffect(() => {
    localStorage.setItem('pasarku_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('pasarku_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('pasarku_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem('pasarku_user', JSON.stringify(user));
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (category !== 'Semua' && p.category !== category) return false;
        if (condition !== 'Semua' && p.condition !== condition) return false;
        const minPrice = Math.min(...p.offers.map((o) => o.price));
        if (minPrice > maxPrice) return false;
        if (location !== 'Semua Lokasi' && !p.offers.some((o) => o.city === location)) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.offers.some((o) => o.seller.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const minA = Math.min(...a.offers.map((o) => o.price));
        const minB = Math.min(...b.offers.map((o) => o.price));
        const soldA = a.offers.reduce((sum, o) => sum + o.sold, 0);
        const soldB = b.offers.reduce((sum, o) => sum + o.sold, 0);
        if (sortBy === 'price_asc') return minA - minB;
        if (sortBy === 'price_desc') return minB - minA;
        return soldB - soldA;
      });
  }, [products, search, category, condition, location, sortBy, maxPrice]);

  const handleToggleWishlist = (productId) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Dihapus dari wishlist' : 'Disimpan ke wishlist');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddToCart = (product, offer) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.offerId === offer.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx].qty += 1;
        return updated;
      }
      return [
        ...prev,
        {
          offerId: offer.id,
          productId: product.id,
          name: product.name,
          image: product.image,
          seller: offer.seller,
          price: offer.price,
          qty: 1,
        },
      ];
    });
    showToast(`${product.name} ditambahkan ke keranjang`);
    setSelectedProduct(null);
  };

  const handleRemoveCart = (offerId) => {
    setCart((prev) => prev.filter((item) => item.offerId !== offerId));
  };

  const handleSellSubmit = (e) => {
    e.preventDefault();
    if (!sellForm.name || !sellForm.price) return;
    const newProduct = {
      id: 'prod-' + Date.now(),
      name: sellForm.name,
      category: sellForm.category,
      condition: sellForm.condition,
      image:
        sellForm.image ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      description: sellForm.description || 'Barang berkualitas siap kirim.',
      offers: [
        {
          id: 'off-' + Date.now(),
          seller: sellForm.seller || (user ? user.name : 'Penjual Pasarku'),
          city: sellForm.city,
          price: Number(sellForm.price),
          rating: 5.0,
          sold: 0,
          stock: 1,
        },
      ],
    };
    setProducts((prev) => [newProduct, ...prev]);
    setSellForm({
      name: '',
      category: 'Elektronik',
      condition: 'Baru',
      price: '',
      city: 'Jakarta',
      seller: '',
      image: '',
      description: '',
    });
    setShowSell(false);
    showToast('Barang berhasil diposting ke Pasarku!');
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (!authName.trim()) return;
    setUser({ name: authName.trim() });
    setAuthName('');
    setShowAuth(false);
    showToast(`Selamat datang, ${authName.trim()}!`);
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        search={search}
        onSearchChange={setSearch}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        user={user}
        onOpenCart={() => setShowCart(true)}
        onOpenWishlist={() => setShowWishlist(true)}
        onOpenSell={() => setShowSell(true)}
        onOpenAuth={() => setShowAuth(true)}
        onReset={() => {
          setSearch('');
          setCategory('Semua');
          setCondition('Semua');
          setLocation('Semua Lokasi');
          setMaxPrice(20000000);
        }}
      />

      <main className="container" style={{ flex: 1 }}>
        <section className="filter-bar">
          <div className="categories-row">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`pill ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="controls-row">
            <div className="filters-group">
              <select
                className="select-input"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option value="Semua">Semua Kondisi</option>
                <option value="Baru">Baru</option>
                <option value="Bekas">Bekas</option>
              </select>

              <select
                className="select-input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>

              <select
                className="select-input"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
              >
                <option value={20000000}>Semua Harga</option>
                <option value={500000}>Di bawah Rp 500 rb</option>
                <option value={1000000}>Di bawah Rp 1 jt</option>
                <option value={5000000}>Di bawah Rp 5 jt</option>
                <option value={10000000}>Di bawah Rp 10 jt</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Urutkan:</span>
              <select
                className="select-input"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="popular">Terpopuler</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </section>

        <div className="info-banner">
          <Sparkles size={18} />
          <span>
            <strong>Produk otomatis dikelompokkan!</strong> Klik tombol <strong>Bandingkan</strong> pada kartu untuk melihat harga termurah dari berbagai penjual.
          </span>
        </div>

        <div className="meta-count">{filteredProducts.length} produk ditemukan</div>

        {filteredProducts.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={40} style={{ marginBottom: 10, opacity: 0.4 }} />
            <p>Tidak ada barang yang cocok dengan filter pencarianmu.</p>
          </div>
        ) : (
          <section className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={handleToggleWishlist}
                onOpenDetail={setSelectedProduct}
                onQuickAdd={handleAddToCart}
              />
            ))}
          </section>
        )}
      </main>

      <Footer />

      <DetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Modal */}
      {showCart && (
        <div className="overlay" onClick={() => setShowCart(false)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Keranjang Belanja ({cartCount})</h3>
              <button className="btn-icon" onClick={() => setShowCart(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {cart.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>
                  Keranjang masih kosong.
                </p>
              ) : (
                <>
                  <div className="seller-list">
                    {cart.map((item) => (
                      <div key={item.offerId} className="seller-row">
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.name}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {item.seller} • {item.qty}x {formatRupiah(item.price)}
                          </div>
                        </div>
                        <button className="btn-icon" onClick={() => handleRemoveCart(item.offerId)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, fontWeight: 800 }}>
                    <span>Total</span>
                    <span style={{ color: 'var(--primary)' }}>{formatRupiah(cartTotal)}</span>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: 14 }}
                    onClick={() => {
                      setCart([]);
                      setShowCart(false);
                      showToast('Checkout berhasil! Pesanan sedang diproses.');
                    }}
                  >
                    Checkout Sekarang
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Wishlist Modal */}
      {showWishlist && (
        <div className="overlay" onClick={() => setShowWishlist(false)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Wishlist Saya ({wishlistProducts.length})</h3>
              <button className="btn-icon" onClick={() => setShowWishlist(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {wishlistProducts.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                  <Heart size={32} style={{ opacity: 0.4, marginBottom: 8 }} />
                  <p>Belum ada barang yang disimpan.</p>
                </div>
              ) : (
                <div className="seller-list">
                  {wishlistProducts.map((p) => (
                    <div key={p.id} className="seller-row">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 700 }}>
                          Mulai {formatRupiah(Math.min(...p.offers.map((o) => o.price)))}
                        </div>
                      </div>
                      <button
                        className="btn btn-outline"
                        onClick={() => {
                          setShowWishlist(false);
                          setSelectedProduct(p);
                        }}
                      >
                        Lihat
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sell Modal */}
      {showSell && (
        <div className="overlay" onClick={() => setShowSell(false)}>
          <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Jual Barang Baru</h3>
              <button className="btn-icon" onClick={() => setShowSell(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <form className="form-grid" onSubmit={handleSellSubmit}>
                <div className="form-group">
                  <label>Nama Barang</label>
                  <input
                    className="form-control"
                    required
                    value={sellForm.name}
                    onChange={(e) => setSellForm({ ...sellForm, name: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Kategori</label>
                    <select
                      className="form-control"
                      value={sellForm.category}
                      onChange={(e) => setSellForm({ ...sellForm, category: e.target.value })}
                    >
                      {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Kondisi</label>
                    <select
                      className="form-control"
                      value={sellForm.condition}
                      onChange={(e) => setSellForm({ ...sellForm, condition: e.target.value })}
                    >
                      <option value="Baru">Baru</option>
                      <option value="Bekas">Bekas</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label>Harga (Rp)</label>
                    <input
                      type="number"
                      className="form-control"
                      required
                      value={sellForm.price}
                      onChange={(e) => setSellForm({ ...sellForm, price: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Kota</label>
                    <input
                      className="form-control"
                      value={sellForm.city}
                      onChange={(e) => setSellForm({ ...sellForm, city: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Nama Toko / Penjual</label>
                  <input
                    className="form-control"
                    value={sellForm.seller}
                    onChange={(e) => setSellForm({ ...sellForm, seller: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>URL Foto Produk (opsional)</label>
                  <input
                    className="form-control"
                    placeholder="https://..."
                    value={sellForm.image}
                    onChange={(e) => setSellForm({ ...sellForm, image: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Deskripsi</label>
                  <textarea
                    className="form-control"
                    value={sellForm.description}
                    onChange={(e) => setSellForm({ ...sellForm, description: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Posting Barang
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && (
        <div className="overlay" onClick={() => setShowAuth(false)}>
          <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{user ? 'Akun Saya' : 'Masuk ke Pasarku'}</h3>
              <button className="btn-icon" onClick={() => setShowAuth(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              {user ? (
                <div style={{ textAlign: 'center' }}>
                  <p style={{ marginBottom: 14 }}>
                    Masuk sebagai <strong>{user.name}</strong>
                  </p>
                  <button
                    className="btn btn-outline"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setUser(null);
                      setShowAuth(false);
                      showToast('Berhasil keluar akun');
                    }}
                  >
                    Keluar
                  </button>
                </div>
              ) : (
                <form className="form-grid" onSubmit={handleAuthSubmit}>
                  <div className="form-group">
                    <label>Nama Tampilan</label>
                    <input
                      className="form-control"
                      placeholder="Contoh: Restu"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Masuk
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
