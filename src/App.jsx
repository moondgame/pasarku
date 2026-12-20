import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Zap, ShieldCheck, Truck, RotateCcw, BadgePercent, Ticket, Scale,
  AlertTriangle, X, Bell, Heart, CheckCircle2,
} from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import ProductCard from './components/ProductCard.jsx';
import ProductSkeleton from './components/ProductSkeleton.jsx';
import SplitHeading from './components/SplitHeading.jsx';
import DetailModal from './components/DetailModal.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import OrdersModal from './components/OrdersModal.jsx';
import SellerDashboardModal from './components/SellerDashboardModal.jsx';
import AuthModal from './components/AuthModal.jsx';
import CompareModal from './components/CompareModal.jsx';
import ChatModal from './components/ChatModal.jsx';
import Footer from './components/Footer.jsx';
import {
  INITIAL_PRODUCTS, CATEGORIES, LOCATIONS, VOUCHERS, LEGAL_TEXTS,
} from './data/products.js';
import { MATERIAL_PALETTES } from './data/themes.js';
import { useSmoothScroll } from './hooks/useSmoothScroll.js';
import { formatTimeLeft, formatRupiah } from './utils/format.js';
import {
  loadProtected, saveProtected, clearAllPasarkuStorage,
  createAuditEntry, generateRandomHex,
} from './utils/security.js';

gsap.registerPlugin(ScrollTrigger);

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const SLIDES = [
  { id: 'hero', label: 'Beranda' },
  { id: 'promo', label: 'Keunggulan & Voucher' },
  { id: 'flash', label: 'Flash Sale' },
  { id: 'katalog', label: 'Katalog Produk' },
];

export default function App() {
  const [tamperWarning, setTamperWarning] = useState(null);

  const onTamper = useCallback((key) => {
    setTamperWarning(`Perubahan tidak sah terdeteksi pada data "${key}". Data direset ke versi aman.`);
  }, []);

  const [products, setProducts] = useState(() => loadProtected('products', INITIAL_PRODUCTS, onTamper));
  const [cart, setCart] = useState(() => loadProtected('cart', [], onTamper));
  const [wishlist, setWishlist] = useState(() => loadProtected('wishlist', [], onTamper));
  const [orders, setOrders] = useState(() => loadProtected('orders', [], onTamper));
  const [claimedVouchers, setClaimedVouchers] = useState(() => loadProtected('vouchers', ['GRATISONGKIR'], onTamper));
  const [accounts, setAccounts] = useState(() => loadProtected('accounts', [], onTamper));
  const [session, setSession] = useState(() => loadProtected('session', null, onTamper));
  const [addresses, setAddresses] = useState(() => loadProtected('addresses', [], onTamper));
  const [loginGuard, setLoginGuard] = useState(() => loadProtected('loginGuard', { fails: 0, lockedUntil: 0 }, onTamper));
  const [auditLogs, setAuditLogs] = useState(() => loadProtected('auditLogs', [], onTamper));
  const [notifications, setNotifications] = useState(() => loadProtected('notifications', [
    { id: 'n-1', text: 'Selamat datang di Pasarku v5! Tema Material You, animasi halus & keamanan server aktif.', read: false },
  ], onTamper));
  const [darkMode, setDarkMode] = useState(() => loadProtected('darkMode', false));
  const [palette, setPalette] = useState(() => loadProtected('palette', 'pandan'));
  const [chatRooms, setChatRooms] = useState(() => loadProtected('chats', {
    'CS Pasarku': [
      { id: 'm-1', from: 'them', text: 'Halo! Ada yang bisa dibantu? Ingat, tim Pasarku tidak pernah meminta OTP atau PIN.', time: '09:00' },
    ],
  }, onTamper));

  // Filter & UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  const [locationFilter, setLocationFilter] = useState('Semua Lokasi');
  const [conditionFilter, setConditionFilter] = useState('Semua');
  const [sortBy, setSortBy] = useState('populer');
  const [onlyFreeShip, setOnlyFreeShip] = useState(false);
  const [onlyCod, setOnlyCod] = useState(false);
  const [onlyMall, setOnlyMall] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [flashTimeLeft, setFlashTimeLeft] = useState(5 * 3600 + 42 * 60 + 18);
  const [isFiltering, setIsFiltering] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSlide, setActiveSlide] = useState('hero');
  const mainRef = useRef(null);
  const filterMountedRef = useRef(false);

  // Modals
  const [detailProduct, setDetailProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutVoucher, setCheckoutVoucher] = useState('');
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [sellerOpen, setSellerOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [activeChatRoom, setActiveChatRoom] = useState('CS Pasarku');
  const [legalTitle, setLegalTitle] = useState(null);
  const [toast, setToast] = useState('');

  const anyModalOpen = Boolean(
    detailProduct || cartOpen || checkoutOpen || ordersOpen || sellerOpen
    || authOpen || wishlistOpen || notifOpen || compareOpen || chatOpen || legalTitle
  );

  const handleScrollProgress = useCallback((p) => {
    setScrollProgress(Math.round(p * 1000) / 1000);
  }, []);

  const { scrollTo } = useSmoothScroll({ locked: anyModalOpen, onProgress: handleScrollProgress });

  const addAudit = useCallback((event, detail, severity = 'info') => {
    setAuditLogs((prev) => [createAuditEntry(event, detail, severity), ...prev].slice(0, 120));
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist protected state
  useEffect(() => { saveProtected('products', products); }, [products]);
  useEffect(() => { saveProtected('cart', cart); }, [cart]);
  useEffect(() => { saveProtected('wishlist', wishlist); }, [wishlist]);
  useEffect(() => { saveProtected('orders', orders); }, [orders]);
  useEffect(() => { saveProtected('vouchers', claimedVouchers); }, [claimedVouchers]);
  useEffect(() => { saveProtected('accounts', accounts); }, [accounts]);
  useEffect(() => { saveProtected('session', session); }, [session]);
  useEffect(() => { saveProtected('addresses', addresses); }, [addresses]);
  useEffect(() => { saveProtected('loginGuard', loginGuard); }, [loginGuard]);
  useEffect(() => { saveProtected('auditLogs', auditLogs); }, [auditLogs]);
  useEffect(() => { saveProtected('notifications', notifications); }, [notifications]);
  useEffect(() => { saveProtected('chats', chatRooms); }, [chatRooms]);

  useEffect(() => {
    saveProtected('darkMode', darkMode);
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const valid = MATERIAL_PALETTES.some((p) => p.id === palette) ? palette : 'pandan';
    saveProtected('palette', valid);
    document.documentElement.setAttribute('data-palette', valid);
    const meta = MATERIAL_PALETTES.find((p) => p.id === valid);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (meta && themeMeta) themeMeta.setAttribute('content', meta.themeColor);
  }, [palette]);

  const flashProducts = useMemo(() => products.filter((p) => p.isFlashSale), [products]);
  const visibleSlides = useMemo(
    () => (flashProducts.length > 0 ? SLIDES : SLIDES.filter((s) => s.id !== 'flash')),
    [flashProducts.length]
  );

  // GSAP slide reveal & active dot tracking
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return undefined;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      visibleSlides.forEach(({ id }) => {
        const sec = document.getElementById(id);
        if (!sec) return;
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 52%',
          end: 'bottom 45%',
          onEnter: () => setActiveSlide(id),
          onEnterBack: () => setActiveSlide(id),
        });
      });

      if (!prefersReduced) {
        gsap.utils.toArray('.slide-reveal').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'power3.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        });
      }
    }, root);

    return () => ctx.revert();
  }, [visibleSlides]);

  // Short skeleton shimmer when switching filters
  useEffect(() => {
    if (!filterMountedRef.current) {
      filterMountedRef.current = true;
      return undefined;
    }
    setIsFiltering(true);
    const t = setTimeout(() => setIsFiltering(false), 240);
    return () => clearTimeout(t);
  }, [category, locationFilter, conditionFilter, sortBy, onlyFreeShip, onlyCod, onlyMall]);

  // Session idle expiry check
  useEffect(() => {
    if (!session) return undefined;
    const checker = setInterval(() => {
      if (Date.now() > session.expiresAt) {
        setSession(null);
        addAudit('Sesi Berakhir', 'Auto-logout karena sesi melewati 30 menit.', 'warn');
        showToast('Sesi login berakhir demi keamanan. Silakan masuk ulang.');
      }
    }, 30000);
    return () => clearInterval(checker);
  }, [session, addAudit, showToast]);

  // Deep link ?produk=id
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get('produk');
    if (pid) {
      const found = products.find((p) => p.id === pid);
      if (found) setDetailProduct(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Flash sale timer
  useEffect(() => {
    const timer = setInterval(() => setFlashTimeLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, []);

  // ESC closes open modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDetailProduct(null);
        setCartOpen(false);
        setCheckoutOpen(false);
        setOrdersOpen(false);
        setSellerOpen(false);
        setAuthOpen(false);
        setWishlistOpen(false);
        setNotifOpen(false);
        setCompareOpen(false);
        setChatOpen(false);
        setLegalTitle(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentUser = useMemo(() => {
    if (!session || Date.now() > session.expiresAt) return null;
    return accounts.find((a) => a.id === session.userId) || null;
  }, [session, accounts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (category !== 'Semua' && p.category !== category) return false;
        if (conditionFilter !== 'Semua' && p.condition !== conditionFilter) return false;
        if (onlyFreeShip && !p.freeShipping) return false;
        if (onlyCod && !p.cod) return false;
        if (onlyMall && !p.mall) return false;
        if (locationFilter !== 'Semua Lokasi' && !p.offers.some((o) => o.city === locationFilter)) return false;
        if (q) {
          const hay = `${p.name} ${p.sku || ''} ${p.category} ${p.offers.map((o) => o.seller + ' ' + o.city).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const minA = Math.min(...a.offers.map((o) => o.price));
        const minB = Math.min(...b.offers.map((o) => o.price));
        const soldA = a.offers.reduce((s, o) => s + o.sold, 0);
        const soldB = b.offers.reduce((s, o) => s + o.sold, 0);
        if (sortBy === 'termurah') return minA - minB;
        if (sortBy === 'termahal') return minB - minA;
        if (sortBy === 'terlaris') return soldB - soldA;
        if (sortBy === 'diskon') return (b.discountPct || 0) - (a.discountPct || 0);
        return soldB - soldA;
      });
  }, [products, searchQuery, category, locationFilter, conditionFilter, sortBy, onlyFreeShip, onlyCod, onlyMall]);

  const compareProducts = useMemo(() => products.filter((p) => compareIds.includes(p.id)), [products, compareIds]);
  const selectedCartItems = useMemo(() => cart.filter((c) => c.selected !== false), [cart]);
  const unreadNotif = notifications.filter((n) => !n.read).length;
  const cd = formatTimeLeft(flashTimeLeft);

  const pushNotif = (text) => {
    setNotifications((prev) => [{ id: 'n-' + Date.now(), text, read: false }, ...prev].slice(0, 30));
  };

  const handleAddToCart = (product, offer, variant = 'Standar') => {
    if (offer.stock <= 0) return showToast('Stok produk sedang habis');
    const cartKey = `${product.id}__${offer.id}__${variant}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        if (existing.qty >= offer.stock) {
          showToast(`Maksimal stok tersedia: ${offer.stock}`);
          return prev;
        }
        return prev.map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          cartKey,
          productId: product.id,
          offerId: offer.id,
          name: product.name,
          seller: offer.seller,
          variant,
          price: offer.price,
          maxStock: offer.stock,
          qty: 1,
          image: product.image,
          selected: true,
        },
      ];
    });
    showToast(`Ditambahkan ke keranjang (${offer.seller})`);
  };

  const handleChangeQty = (cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.cartKey !== cartKey) return i;
          const next = i.qty + delta;
          if (i.maxStock && next > i.maxStock) {
            showToast(`Maksimal stok tersedia: ${i.maxStock}`);
            return i;
          }
          return { ...i, qty: next };
        })
        .filter((i) => i.qty > 0)
    );
  };

  const handleToggleWishlist = (pid) => {
    setWishlist((prev) => {
      const exists = prev.includes(pid);
      showToast(exists ? 'Dihapus dari wishlist' : 'Disimpan ke wishlist');
      return exists ? prev.filter((id) => id !== pid) : [...prev, pid];
    });
  };

  const handleToggleCompare = (pid) => {
    setCompareIds((prev) => {
      if (prev.includes(pid)) return prev.filter((id) => id !== pid);
      if (prev.length >= 4) {
        showToast('Maksimal 4 produk untuk dibandingkan');
        return prev;
      }
      return [...prev, pid];
    });
  };

  const handleOrderCreated = (order, purchasedItems) => {
    setOrders((prev) => [order, ...prev]);
    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        offers: p.offers.map((o) => {
          const hit = purchasedItems.find((pi) => pi.offerId === o.id);
          if (!hit) return o;
          return { ...o, stock: Math.max(0, o.stock - hit.qty), sold: o.sold + hit.qty };
        }),
      }))
    );
    const purchasedKeys = new Set(purchasedItems.map((pi) => pi.cartKey));
    setCart((prev) => prev.filter((c) => !purchasedKeys.has(c.cartKey)));
    pushNotif(`Pesanan ${order.id} dibuat (${formatRupiah(order.total)}).`);
    addAudit('Checkout Berhasil', `Order ${order.id} total ${formatRupiah(order.total)} (${order.verifiedByServer ? 'server verified' : 'local'})`, 'info');
  };

  const handleSaveProduct = (productObj, isEdit) => {
    setProducts((prev) =>
      isEdit
        ? prev.map((p) => {
            if (p.id !== productObj.id) return p;
            const sortedExisting = [...p.offers].sort((a, b) => a.price - b.price);
            const updatedFirst = {
              ...sortedExisting[0],
              seller: productObj.offers[0].seller,
              city: productObj.offers[0].city,
              price: productObj.offers[0].price,
              stock: productObj.offers[0].stock,
            };
            return {
              ...p,
              ...productObj,
              sku: p.sku || productObj.sku,
              reviews: p.reviews || [],
              offers: [updatedFirst, ...sortedExisting.slice(1)],
            };
          })
        : [productObj, ...prev]
    );
    addAudit(isEdit ? 'Edit Produk' : 'Tambah Produk', `${productObj.name} (${productObj.id})`, 'info');
    showToast(isEdit ? 'Produk diperbarui' : 'Produk berhasil dipasang');
  };

  const handleDeleteProduct = (pid) => {
    setProducts((prev) => prev.filter((p) => p.id !== pid));
    addAudit('Hapus Produk', `Produk ID ${pid} dihapus dari katalog`, 'warn');
    showToast('Produk dihapus');
  };

  const handleUpdateOrderStatus = (oid, status, trackingNumber) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === oid ? { ...o, status, trackingNumber: trackingNumber ?? o.trackingNumber } : o))
    );
    pushNotif(`Status pesanan ${oid}: ${status}`);
    addAudit('Update Pesanan', `${oid} -> ${status}`, 'info');
    showToast(`Pesanan ${oid} diperbarui`);
  };

  const handleSendChat = (room, msg) => {
    const time = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    setChatRooms((prev) => ({
      ...prev,
      [room]: [
        ...(prev[room] || []),
        { id: 'cm-' + Date.now(), from: 'me', text: msg, time },
        { id: 'cr-' + (Date.now() + 1), from: 'them', text: 'Terima kasih, pesanmu diterima! Tim kami akan segera membalas dengan aman.', time },
      ],
    }));
  };

  const handleOpenChatSeller = (sellerName) => {
    setChatRooms((prev) => {
      if (prev[sellerName]) return prev;
      return {
        ...prev,
        [sellerName]: [{ id: 'init-' + Date.now(), from: 'them', text: `Halo! Selamat datang di ${sellerName}. Ada yang ingin ditanyakan?`, time: 'Sekarang' }],
      };
    });
    setActiveChatRoom(sellerName);
    setDetailProduct(null);
    setChatOpen(true);
  };

  const handleExportAudit = () => {
    const blob = new Blob([JSON.stringify(auditLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pasarku-audit-log.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Audit log diunduh');
  };

  const handleWipeAllData = () => {
    clearAllPasarkuStorage();
    window.location.reload();
  };

  const resetHome = () => {
    setSearchQuery('');
    setCategory('Semua');
    setLocationFilter('Semua Lokasi');
    setConditionFilter('Semua');
    setOnlyFreeShip(false);
    setOnlyCod(false);
    setOnlyMall(false);
    scrollTo(0);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <Navbar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          wishlistCount={wishlist.length}
          ordersCount={orders.length}
          cartCount={cart.reduce((s, i) => s + i.qty, 0)}
          unreadNotif={unreadNotif}
          unreadChat={0}
          user={currentUser}
          darkMode={darkMode}
          palette={palette}
          onChangePalette={(next) => {
            setPalette(next);
            const label = MATERIAL_PALETTES.find((p) => p.id === next)?.label || next;
            showToast(`Palet warna diganti ke ${label}`);
          }}
          scrollProgress={scrollProgress}
          onToggleDark={() => setDarkMode(!darkMode)}
          onResetHome={resetHome}
          onOpenSeller={() => setSellerOpen(true)}
          onOpenLegal={(title) => setLegalTitle(title)}
          onOpenChat={() => setChatOpen(true)}
          onOpenWishlist={() => setWishlistOpen(true)}
          onOpenOrders={() => setOrdersOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenNotif={() => {
            setNotifOpen(true);
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }}
        />

        {tamperWarning && (
          <div className="sec-alert-bar">
            <div className="sec-alert-inner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <AlertTriangle size={16} /> {tamperWarning}
              </span>
              <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setTamperWarning(null)}>
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* SLIDE DOT NAV */}
        <nav className="slide-dots" aria-label="Navigasi bagian halaman">
          {visibleSlides.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`slide-dot ${activeSlide === s.id ? 'active' : ''}`}
              title={s.label}
              aria-label={`Lompat ke ${s.label}`}
              aria-current={activeSlide === s.id ? 'true' : undefined}
              onClick={() => scrollTo(`#${s.id}`)}
            />
          ))}
        </nav>

        <main ref={mainRef} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* SLIDE 1: HERO */}
          <section id="hero" className="band band-hero">
            <div className="band-inner">
              <div className="hero-grid">
                <motion.div
                  className="hero-main"
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="hero-tag"><ShieldCheck size={14} /> Material You &amp; Transaksi Aman v5</span>
                  <SplitHeading
                    as="h1"
                    text="Belanja Hemat, Bandingkan Toko & Tetap Aman 100%"
                    immediate
                    stagger={0.05}
                  />
                  <p>
                    Bandingkan harga &amp; spesifikasi antar penjual, nikmati Flash Sale, checkout terverifikasi server, dan perlindungan data sesuai UU PDP.
                  </p>
                  <div className="hero-cta-row">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      className="btn-primary hero-cta-light"
                      onClick={() => scrollTo('#katalog')}
                    >
                      Jelajahi Katalog
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      className="btn-outline hero-cta-ghost"
                      onClick={() => setSellerOpen(true)}
                    >
                      Buka Seller Center
                    </motion.button>
                  </div>
                </motion.div>

                <div className="hero-side">
                  <motion.div
                    className="promo-tile"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => setCompareOpen(true)}
                  >
                    <div>
                      <strong style={{ fontSize: 15.5 }}>Bandingkan Spesifikasi</strong>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>Pilih hingga 4 produk berdampingan</div>
                    </div>
                    <div className="promo-tile-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                      <Scale size={22} />
                    </div>
                  </motion.div>
                  <motion.div
                    className="promo-tile"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onClick={() => setAuthOpen(true)}
                  >
                    <div>
                      <strong style={{ fontSize: 15.5 }}>Proteksi 2FA &amp; PIN Transaksi</strong>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>Anti brute-force, PBKDF2 &amp; audit log</div>
                    </div>
                    <div className="promo-tile-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
                      <ShieldCheck size={22} />
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </section>

          {/* SLIDE 2: TRUST & VOUCHER */}
          <section id="promo" className="band band-trust">
            <div className="band-inner slide-reveal">
              <div className="trust-strip">
                <div className="trust-item"><div className="trust-icon"><ShieldCheck size={18} /></div><div><strong>Rekening Bersama</strong><span>Dana aman sampai barang tiba</span></div></div>
                <div className="trust-item"><div className="trust-icon"><Truck size={18} /></div><div><strong>Gratis Ongkir &amp; COD</strong><span>JNE, J&amp;T, SiCepat, Same Day</span></div></div>
                <div className="trust-item"><div className="trust-icon"><RotateCcw size={18} /></div><div><strong>Retur 7 Hari</strong><span>Mudah jika tidak sesuai deskripsi</span></div></div>
                <div className="trust-item"><div className="trust-icon"><BadgePercent size={18} /></div><div><strong>Header Keamanan Penuh</strong><span>HSTS, CSP ketat &amp; Anti-Clickjacking</span></div></div>
              </div>

              <div className="voucher-bar" aria-label="Voucher Promo">
                {VOUCHERS.map((v) => {
                  const claimed = claimedVouchers.includes(v.code);
                  return (
                    <motion.div key={v.code} whileHover={{ y: -2 }} className="voucher-card">
                      <div>
                        <div className="voucher-code"><Ticket size={13} style={{ verticalAlign: 'middle' }} /> {v.code}</div>
                        <div className="voucher-desc">{v.title} • Min {formatRupiah(v.minSpend)}</div>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        className={claimed ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}
                        onClick={() => {
                          if (!claimed) setClaimedVouchers((prev) => [...prev, v.code]);
                          setCheckoutVoucher(v.code);
                          showToast(`Voucher ${v.code} siap dipakai saat checkout!`);
                        }}
                      >
                        {claimed ? 'Tersimpan' : 'Klaim'}
                      </motion.button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SLIDE 3: FLASH SALE */}
          {flashProducts.length > 0 && (
            <section id="flash" className="band band-flash">
              <div className="band-inner slide-reveal">
                <div className="flash-box">
                  <div className="flash-header">
                    <div className="flash-title">
                      <Zap size={22} fill="currentColor" />
                      <SplitHeading as="span" text="FLASH SALE HARI INI" stagger={0.04} />
                      <div className="countdown"><span>{cd.h}</span>:<span>{cd.m}</span>:<span>{cd.sec}</span></div>
                    </div>
                    <button className="btn-outline btn-sm" onClick={() => { setSortBy('diskon'); scrollTo('#katalog'); }}>
                      Lihat Diskon Tertinggi
                    </button>
                  </div>
                  <div className="product-grid">
                    {flashProducts.slice(0, 4).map((p) => (
                      <ProductCard
                        key={'fl-' + p.id}
                        product={p}
                        isWished={wishlist.includes(p.id)}
                        isCompared={compareIds.includes(p.id)}
                        onToggleWishlist={handleToggleWishlist}
                        onToggleCompare={handleToggleCompare}
                        onOpenDetail={setDetailProduct}
                        onQuickAdd={(prod, offer) => handleAddToCart(prod, offer)}
                        showFlashProgress
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SLIDE 4: KATALOG */}
          <section id="katalog" className="band band-catalog">
            <div className="band-inner slide-reveal">
              <div className="section-head">
                <SplitHeading as="h2" text={`Katalog Produk (${filteredProducts.length})`} stagger={0.045} />
              </div>

              <div className="cat-pills">
                {CATEGORIES.map((c) => (
                  <button key={c} className={`pill ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>
                    {c}
                  </button>
                ))}
              </div>

              <div className="filter-bar">
                <div className="filter-group">
                  <select className="select-ctrl" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
                    {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                  <select className="select-ctrl" value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)}>
                    <option value="Semua">Semua Kondisi</option>
                    <option value="Baru">Baru</option>
                    <option value="Bekas">Bekas</option>
                  </select>
                  <button className={`toggle-chip ${onlyFreeShip ? 'active' : ''}`} onClick={() => setOnlyFreeShip(!onlyFreeShip)}>Gratis Ongkir</button>
                  <button className={`toggle-chip ${onlyCod ? 'active' : ''}`} onClick={() => setOnlyCod(!onlyCod)}>COD</button>
                  <button className={`toggle-chip ${onlyMall ? 'active' : ''}`} onClick={() => setOnlyMall(!onlyMall)}>Mall</button>
                </div>
                <select className="select-ctrl" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="populer">Terpopuler / Terlaris</option>
                  <option value="termurah">Harga Termurah</option>
                  <option value="termahal">Harga Tertinggi</option>
                  <option value="diskon">Diskon Terbesar</option>
                </select>
              </div>

              {isFiltering ? (
                <ProductSkeleton count={Math.min(8, Math.max(4, filteredProducts.length || 4))} />
              ) : filteredProducts.length === 0 ? (
                <div className="empty-state">
                  <p style={{ fontWeight: 700, marginBottom: 8 }}>Produk tidak ditemukan</p>
                  <button className="btn-outline btn-sm" onClick={resetHome}>Reset Semua Filter</button>
                </div>
              ) : (
                <div className="product-grid">
                  <AnimatePresence mode="popLayout">
                    {filteredProducts.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        isWished={wishlist.includes(p.id)}
                        isCompared={compareIds.includes(p.id)}
                        onToggleWishlist={handleToggleWishlist}
                        onToggleCompare={handleToggleCompare}
                        onOpenDetail={setDetailProduct}
                        onQuickAdd={(prod, offer) => handleAddToCart(prod, offer)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </section>
        </main>

        <Footer
          onOpenLegal={setLegalTitle}
          onOpenSeller={() => setSellerOpen(true)}
          onOpenChat={() => setChatOpen(true)}
        />

        <AnimatePresence>
          {compareIds.length > 0 && (
            <motion.div
              className="compare-tray"
              initial={{ opacity: 0, y: 24, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 24, x: '-50%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            >
              <span style={{ fontSize: 13, fontWeight: 700 }}>
                <Scale size={14} style={{ verticalAlign: 'middle' }} /> {compareIds.length}/4 dipilih
              </span>
              <button className="btn-primary btn-sm" onClick={() => setCompareOpen(true)}>Bandingkan Sekarang</button>
              <button
                className="btn-outline btn-sm"
                style={{ color: '#FFFFFF', background: 'rgba(255,255,255,0.16)' }}
                onClick={() => setCompareIds([])}
              >
                Bersihkan
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODALS */}
        <DetailModal
          product={detailProduct}
          user={currentUser}
          onClose={() => setDetailProduct(null)}
          onAddToCart={handleAddToCart}
          onAddReview={(pid, rev) => {
            setProducts((prev) => prev.map((p) => (p.id === pid ? { ...p, reviews: [rev, ...(p.reviews || [])] } : p)));
            setDetailProduct((cur) => (cur && cur.id === pid ? { ...cur, reviews: [rev, ...(cur.reviews || [])] } : cur));
          }}
          onOpenChatSeller={handleOpenChatSeller}
          onReportProduct={(prod, reason) => {
            addAudit('Laporan Produk', `${prod.name} (${prod.id}): ${reason}`, 'warn');
            showToast('Laporan diterima & dicatat di audit keamanan.');
          }}
          onNotify={showToast}
        />

        <CartDrawer
          open={cartOpen}
          cart={cart}
          onClose={() => setCartOpen(false)}
          onToggleItem={(key) => setCart((prev) => prev.map((i) => (i.cartKey === key ? { ...i, selected: i.selected === false } : i)))}
          onToggleAll={() => {
            const allSel = cart.every((i) => i.selected !== false);
            setCart((prev) => prev.map((i) => ({ ...i, selected: !allSel })));
          }}
          onChangeQty={handleChangeQty}
          onRemoveItem={(key) => setCart((prev) => prev.filter((i) => i.cartKey !== key))}
          onApplyBestVoucher={(code) => {
            setCheckoutVoucher(code);
            showToast(`Voucher ${code} diterapkan!`);
          }}
          onProceedCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />

        <CheckoutModal
          open={checkoutOpen}
          items={selectedCartItems}
          user={currentUser}
          addresses={addresses}
          initialVoucherCode={checkoutVoucher}
          onSaveAddress={(addr) => setAddresses((prev) => [addr, ...prev].slice(0, 6))}
          onClose={() => setCheckoutOpen(false)}
          onOrderCreated={handleOrderCreated}
          onNotify={showToast}
        />

        <OrdersModal
          open={ordersOpen}
          orders={orders}
          onClose={() => setOrdersOpen(false)}
          onPayOrder={(oid) => handleUpdateOrderStatus(oid, 'Diproses Penjual')}
          onConfirmReceived={(oid) => handleUpdateOrderStatus(oid, 'Selesai')}
          onRequestReturn={(oid, reason) => {
            setOrders((prev) => prev.map((o) => (o.id === oid ? { ...o, status: 'Pengajuan Retur', returnNote: reason } : o)));
            addAudit('Pengajuan Retur', `${oid}: ${reason}`, 'warn');
            showToast('Pengajuan retur dikirim');
          }}
          onCancelOrder={(oid) => handleUpdateOrderStatus(oid, 'Dibatalkan')}
          onNotify={showToast}
        />

        <SellerDashboardModal
          open={sellerOpen}
          products={products}
          orders={orders}
          auditLogs={auditLogs}
          onClose={() => setSellerOpen(false)}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onExportAudit={handleExportAudit}
          onNotify={showToast}
        />

        <AuthModal
          open={authOpen}
          user={currentUser}
          accounts={accounts}
          loginGuard={loginGuard}
          onSetLoginGuard={setLoginGuard}
          onRegisterAccount={(acc) => setAccounts((prev) => [...prev, acc])}
          onLoginSuccess={(acc) => setSession({ userId: acc.id, token: generateRandomHex(16), expiresAt: Date.now() + SESSION_TIMEOUT_MS })}
          onUpdateProfile={(patch) => {
            if (!currentUser) return;
            setAccounts((prev) => prev.map((a) => (a.id === currentUser.id ? { ...a, ...patch } : a)));
          }}
          onLogout={() => {
            addAudit('Logout', 'Pengguna keluar dari sesi', 'info');
            setSession(null);
            showToast('Kamu telah keluar dari sesi');
          }}
          onWipeAllData={handleWipeAllData}
          onAudit={addAudit}
          onClose={() => setAuthOpen(false)}
        />

        <CompareModal
          open={compareOpen}
          products={compareProducts}
          onClose={() => setCompareOpen(false)}
          onRemove={(pid) => setCompareIds((prev) => prev.filter((id) => id !== pid))}
          onOpenDetail={setDetailProduct}
        />

        <ChatModal
          open={chatOpen}
          rooms={chatRooms}
          activeRoom={activeChatRoom}
          onSelectRoom={setActiveChatRoom}
          onSendMessage={handleSendChat}
          onClose={() => setChatOpen(false)}
        />

        {/* WISHLIST MODAL */}
        {wishlistOpen && (
          <div className="modal-backdrop" onClick={() => setWishlistOpen(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <h3><Heart size={18} color="var(--orange)" /> Wishlist ({wishlist.length})</h3>
                <button className="icon-btn" onClick={() => setWishlistOpen(false)}><X size={18} /></button>
              </div>
              <div className="modal-body">
                {wishlist.length === 0 ? (
                  <div className="empty-state">Belum ada produk favorit.</div>
                ) : (
                  products.filter((p) => wishlist.includes(p.id)).map((p) => (
                    <div key={p.id} className="offer-row">
                      <strong>{p.name}</strong>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn-primary btn-sm" onClick={() => { setWishlistOpen(false); setDetailProduct(p); }}>Lihat</button>
                        <button className="btn-outline btn-sm" onClick={() => handleToggleWishlist(p.id)}>Hapus</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS MODAL */}
        {notifOpen && (
          <div className="modal-backdrop" onClick={() => setNotifOpen(false)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <h3><Bell size={18} /> Notifikasi</h3>
                <button className="icon-btn" onClick={() => setNotifOpen(false)}><X size={18} /></button>
              </div>
              <div className="modal-body">
                {notifications.length === 0 ? (
                  <div className="empty-state">Tidak ada notifikasi.</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} style={{ borderBottom: '1px solid var(--border)', padding: '9px 0', fontSize: 13 }}>
                      {n.text}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* LEGAL MODAL */}
        {legalTitle && (
          <div className="modal-backdrop" onClick={() => setLegalTitle(null)}>
            <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head">
                <h3>{legalTitle}</h3>
                <button className="icon-btn" onClick={() => setLegalTitle(null)}><X size={18} /></button>
              </div>
              <div className="modal-body">
                <p style={{ fontSize: 13.5, lineHeight: 1.65 }}>{LEGAL_TEXTS[legalTitle]}</p>
              </div>
            </div>
          </div>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 18, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 14, x: '-50%' }}
              transition={{ type: 'spring', stiffness: 460, damping: 30 }}
            >
              <CheckCircle2 size={16} /> {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
