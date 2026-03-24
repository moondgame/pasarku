import { useState, useEffect, useRef } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&family=DM+Mono:wght@400;500&display=swap');`;

const CSS = `
${FONT}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --bg: #F7F6F3;
  --surface: #FFFFFF;
  --border: #E8E5DF;
  --text: #1A1916;
  --muted: #8C8880;
  --accent: #2D6A4F;
  --accent-light: #D8F3DC;
  --accent-dim: #52B788;
  --danger: #C0392B;
  --warn: #E67E22;
  --warn-light: #FEF3E2;
  --radius: 14px;
  --shadow: 0 2px 16px rgba(0,0,0,0.06);
  --shadow-lg: 0 8px 40px rgba(0,0,0,0.10);
}
body { font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; }
button { font-family: inherit; cursor: pointer; border: none; outline: none; }
input, textarea { font-family: inherit; outline: none; border: none; }
img { display: block; }
`;

// ─── DUMMY DATA ───────────────────────────────────────────────────
const CATEGORIES = ["Semua", "Elektronik", "Fashion", "Kendaraan", "Rumah", "Olahraga", "Buku"];

const INITIAL_PRODUCTS = [
  { id: 1, title: "iPhone 14 Pro 256GB", price: 9500000, seller: "TokoBudi", location: "Jakarta", category: "Elektronik", condition: "Bekas", image: "📱", rating: 4.8, sold: 23, desc: "Kondisi 95%, no minus, lengkap dengan box dan charger original." },
  { id: 2, title: "iPhone 14 Pro 256GB", price: 9200000, seller: "GadgetMurah", location: "Bandung", category: "Elektronik", condition: "Bekas", image: "📱", rating: 4.5, sold: 11, desc: "Kondisi 90%, layar mulus, baterai 85%. Tanpa box." },
  { id: 3, title: "iPhone 14 Pro 256GB", price: 9800000, seller: "ResmiStore", location: "Surabaya", category: "Elektronik", condition: "Bekas", image: "📱", rating: 4.9, sold: 45, desc: "Kondisi 98%, hampir baru. Fullset lengkap, garansi toko 1 bulan." },
  { id: 4, title: "Sepatu Nike Air Max 270", price: 750000, seller: "SneakerID", location: "Jakarta", category: "Fashion", condition: "Baru", image: "👟", rating: 4.7, sold: 88, desc: "Original 100%, size 40-44 tersedia. Pengiriman aman bubble wrap." },
  { id: 5, title: "Sepatu Nike Air Max 270", price: 680000, seller: "ShoesKing", location: "Medan", category: "Fashion", condition: "Baru", image: "👟", rating: 4.3, sold: 34, desc: "Grade A, tampilan sama persis original. Harga terbaik!" },
  { id: 6, title: "MacBook Air M2 8GB", price: 16500000, seller: "AppleStore99", location: "Jakarta", category: "Elektronik", condition: "Baru", image: "💻", rating: 5.0, sold: 12, desc: "Baru segel, garansi resmi Apple 1 tahun." },
  { id: 7, title: "Sofa Minimalis 3 Seater", price: 2800000, seller: "FurniturePro", location: "Bekasi", category: "Rumah", condition: "Baru", image: "🛋️", rating: 4.6, sold: 7, desc: "Material premium, bisa custom warna. Gratis ongkir Jabodetabek." },
  { id: 8, title: "Raket Badminton Yonex", price: 450000, seller: "SportZone", location: "Yogyakarta", category: "Olahraga", condition: "Baru", image: "🏸", rating: 4.8, sold: 156, desc: "Original Yonex, sudah dipasang senar. Siap pakai." },
  { id: 9, title: "Honda Beat 2022", price: 14500000, seller: "MotoJaya", location: "Surabaya", category: "Kendaraan", condition: "Bekas", image: "🏍️", rating: 4.7, sold: 3, desc: "Km rendah 8000, STNK masih panjang, kondisi mulus." },
  { id: 10, title: "Buku Atomic Habits", price: 85000, seller: "BukuMurahID", location: "Online", category: "Buku", condition: "Baru", image: "📚", rating: 4.9, sold: 302, desc: "Original, bersegel. Edisi Bahasa Indonesia." },
];

const MESSAGES_INIT = {
  "TokoBudi": [{ from: "TokoBudi", text: "Halo! Ada yang bisa saya bantu?", time: "10:00" }],
  "GadgetMurah": [{ from: "GadgetMurah", text: "Selamat datang! Barang ready stok.", time: "09:30" }],
};

// ─── UTILS ────────────────────────────────────────────────────────
const fmt = (n) => "Rp " + n.toLocaleString("id-ID");
const groupBySimilar = (products) => {
  const groups = {};
  products.forEach(p => {
    const key = p.title.toLowerCase();
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });
  return groups;
};

// ─── COMPONENTS ───────────────────────────────────────────────────

function Avatar({ name, size = 32 }) {
  const colors = ["#2D6A4F","#1A6B8A","#8B5E3C","#6B3FA0","#A0522D"];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: color, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 600, fontSize: size * 0.4, flexShrink: 0 }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function Badge({ children, color = "var(--accent)", bg = "var(--accent-light)" }) {
  return <span style={{ background: bg, color, borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{children}</span>;
}

function StarRating({ rating }) {
  return <span style={{ color: "#F4A340", fontSize: 12, fontWeight: 600 }}>{"★".repeat(Math.round(rating))}{"☆".repeat(5 - Math.round(rating))} <span style={{ color: "var(--muted)", fontWeight: 400 }}>{rating}</span></span>;
}

function ProductCard({ product, onView, onChat, onAddCart, inCart, compareList, onCompare }) {
  const inCompare = compareList.some(p => p.id === product.id);
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden", display: "flex", flexDirection: "column", transition: "box-shadow 0.2s", boxShadow: "var(--shadow)" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "var(--shadow-lg)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "var(--shadow)"}
    >
      <div style={{ background: "var(--bg)", height: 140, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, position: "relative" }}>
        {product.image}
        <span style={{ position: "absolute", top: 10, left: 10 }}>
          <Badge color={product.condition === "Baru" ? "var(--accent)" : "var(--warn)"} bg={product.condition === "Baru" ? "var(--accent-light)" : "var(--warn-light)"}>{product.condition}</Badge>
        </span>
        <button onClick={() => onCompare(product)} style={{ position: "absolute", top: 8, right: 8, background: inCompare ? "var(--accent)" : "var(--surface)", color: inCompare ? "#fff" : "var(--muted)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 8px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>
          {inCompare ? "✓ Bandingkan" : "+ Bandingkan"}
        </button>
      </div>
      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.4 }}>{product.title}</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: "var(--accent)" }}>{fmt(product.price)}</div>
        <StarRating rating={product.rating} />
        <div style={{ fontSize: 12, color: "var(--muted)" }}>📍 {product.location} · {product.sold} terjual</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
          <Avatar name={product.seller} size={20} />
          <span style={{ fontSize: 12, color: "var(--muted)" }}>{product.seller}</span>
        </div>
      </div>
      <div style={{ padding: "0 16px 14px", display: "flex", gap: 8 }}>
        <button onClick={() => onView(product)} style={{ flex: 1, background: "var(--bg)", color: "var(--text)", borderRadius: 10, padding: "8px 0", fontSize: 13, fontWeight: 500, border: "1px solid var(--border)" }}>Detail</button>
        <button onClick={() => onChat(product)} style={{ flex: 1, background: "var(--bg)", color: "var(--text)", borderRadius: 10, padding: "8px 0", fontSize: 13, fontWeight: 500, border: "1px solid var(--border)" }}>💬 Chat</button>
        <button onClick={() => onAddCart(product)} style={{ flex: 1, background: inCart ? "var(--accent-light)" : "var(--accent)", color: inCart ? "var(--accent)" : "#fff", borderRadius: 10, padding: "8px 0", fontSize: 13, fontWeight: 600 }}>
          {inCart ? "✓ Keranjang" : "+ Beli"}
        </button>
      </div>
    </div>
  );
}

function CompareBar({ list, onRemove, onClear, onOpenCompare }) {
  if (list.length === 0) return null;
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "var(--surface)", borderTop: "2px solid var(--border)", padding: "12px 24px", display: "flex", alignItems: "center", gap: 12, zIndex: 100, boxShadow: "0 -4px 20px rgba(0,0,0,0.08)" }}>
      <span style={{ fontWeight: 600, fontSize: 13, color: "var(--muted)", whiteSpace: "nowrap" }}>🔍 Bandingkan ({list.length}/3):</span>
      <div style={{ display: "flex", gap: 8, flex: 1, flexWrap: "wrap" }}>
        {list.map(p => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 10px", fontSize: 13 }}>
            <span>{p.image} {p.title.substring(0, 18)}{p.title.length > 18 ? "..." : ""}</span>
            <button onClick={() => onRemove(p.id)} style={{ background: "none", color: "var(--muted)", fontSize: 14, fontWeight: 700 }}>×</button>
          </div>
        ))}
      </div>
      {list.length >= 2 && (
        <button onClick={onOpenCompare} style={{ background: "var(--accent)", color: "#fff", borderRadius: 10, padding: "8px 18px", fontWeight: 600, fontSize: 13, whiteSpace: "nowrap" }}>Bandingkan Sekarang</button>
      )}
      <button onClick={onClear} style={{ background: "none", color: "var(--muted)", fontSize: 13 }}>Hapus Semua</button>
    </div>
  );
}

function CompareModal({ list, onClose }) {
  const fields = [
    { label: "Harga", key: "price", fmt: fmt },
    { label: "Kondisi", key: "condition" },
    { label: "Penjual", key: "seller" },
    { label: "Lokasi", key: "location" },
    { label: "Rating", key: "rating" },
    { label: "Terjual", key: "sold", fmt: v => v + "x" },
  ];
  const minPrice = Math.min(...list.map(p => p.price));
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", width: "100%", maxWidth: 700, maxHeight: "90vh", overflow: "auto", padding: 28, boxShadow: "var(--shadow-lg)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>🔍 Perbandingan Harga</div>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 12px", fontWeight: 600, color: "var(--muted)" }}>✕ Tutup</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: `140px repeat(${list.length}, 1fr)`, gap: 1, background: "var(--border)", borderRadius: 10, overflow: "hidden" }}>
          <div style={{ background: "var(--bg)", padding: 12 }} />
          {list.map(p => (
            <div key={p.id} style={{ background: "var(--surface)", padding: 14, textAlign: "center" }}>
              <div style={{ fontSize: 36 }}>{p.image}</div>
              <div style={{ fontWeight: 600, fontSize: 13, marginTop: 6 }}>{p.title}</div>
              {p.price === minPrice && <Badge>Harga Terbaik 🏆</Badge>}
            </div>
          ))}
          {fields.map(f => (
            <>
              <div style={{ background: "var(--bg)", padding: "10px 14px", fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "flex", alignItems: "center" }}>{f.label}</div>
              {list.map(p => (
                <div key={p.id} style={{ background: "var(--surface)", padding: "10px 14px", textAlign: "center", fontSize: 13, fontWeight: f.key === "price" ? 700 : 400, color: f.key === "price" && p.price === minPrice ? "var(--accent)" : "var(--text)" }}>
                  {f.fmt ? f.fmt(p[f.key]) : p[f.key]}
                  {f.key === "rating" && " ⭐"}
                </div>
              ))}
            </>
          ))}
          <div style={{ background: "var(--bg)", padding: "10px 14px", fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "flex", alignItems: "center" }}>Deskripsi</div>
          {list.map(p => (
            <div key={p.id} style={{ background: "var(--surface)", padding: "10px 14px", fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>{p.desc}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProductModal({ product, onClose, onChat, onAddCart, inCart }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", width: "100%", maxWidth: 500, padding: 28, boxShadow: "var(--shadow-lg)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <Badge color={product.condition === "Baru" ? "var(--accent)" : "var(--warn)"} bg={product.condition === "Baru" ? "var(--accent-light)" : "var(--warn-light)"}>{product.condition}</Badge>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 12px", color: "var(--muted)", fontWeight: 600 }}>✕</button>
        </div>
        <div style={{ fontSize: 64, textAlign: "center", background: "var(--bg)", borderRadius: 12, padding: 20, marginBottom: 16 }}>{product.image}</div>
        <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>{product.title}</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)", marginBottom: 8 }}>{fmt(product.price)}</div>
        <StarRating rating={product.rating} />
        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4, marginBottom: 12 }}>📍 {product.location} · {product.sold} terjual · {product.category}</div>
        <div style={{ background: "var(--bg)", borderRadius: 10, padding: "12px 14px", fontSize: 13, lineHeight: 1.6, color: "var(--text)", marginBottom: 16 }}>{product.desc}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <Avatar name={product.seller} size={36} />
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{product.seller}</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Penjual</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => { onChat(product); onClose(); }} style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "11px 0", fontWeight: 600, fontSize: 14 }}>💬 Chat Penjual</button>
          <button onClick={() => { onAddCart(product); onClose(); }} style={{ flex: 1.5, background: inCart ? "var(--accent-light)" : "var(--accent)", color: inCart ? "var(--accent)" : "#fff", borderRadius: 10, padding: "11px 0", fontWeight: 700, fontSize: 14 }}>
            {inCart ? "✓ Di Keranjang" : "🛒 Masukkan Keranjang"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CartDrawer({ cart, onClose, onRemove, onCheckout }) {
  const total = cart.reduce((s, p) => s + p.price, 0);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 200, display: "flex", justifyContent: "flex-end" }}>
      <div style={{ background: "var(--surface)", width: "100%", maxWidth: 380, height: "100%", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-lg)" }}>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>🛒 Keranjang ({cart.length})</div>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 12px", fontWeight: 600, color: "var(--muted)" }}>✕</button>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: "16px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
          {cart.length === 0 && <div style={{ textAlign: "center", color: "var(--muted)", paddingTop: 40 }}>Keranjang kosong</div>}
          {cart.map((p, i) => (
            <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", background: "var(--bg)", borderRadius: 12, padding: 12 }}>
              <div style={{ fontSize: 32, background: "var(--surface)", borderRadius: 8, padding: 8 }}>{p.image}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{p.title}</div>
                <div style={{ fontWeight: 700, color: "var(--accent)", fontSize: 14 }}>{fmt(p.price)}</div>
                <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.seller}</div>
              </div>
              <button onClick={() => onRemove(i)} style={{ background: "none", color: "var(--danger)", fontSize: 18, fontWeight: 700 }}>×</button>
            </div>
          ))}
        </div>
        {cart.length > 0 && (
          <div style={{ padding: "16px 24px", borderTop: "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
              <span style={{ fontWeight: 600 }}>Total</span>
              <span style={{ fontWeight: 700, fontSize: 18, color: "var(--accent)" }}>{fmt(total)}</span>
            </div>
            <button onClick={onCheckout} style={{ width: "100%", background: "var(--accent)", color: "#fff", borderRadius: 12, padding: "13px 0", fontWeight: 700, fontSize: 15 }}>Checkout Sekarang</button>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatDrawer({ onClose, activeChat, messages, setMessages }) {
  const [input, setInput] = useState("");
  const endRef = useRef(null);
  const chatMessages = messages[activeChat] || [];

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

  const send = () => {
    if (!input.trim()) return;
    const newMsg = { from: "Saya", text: input.trim(), time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) };
    setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), newMsg] }));
    setInput("");
    setTimeout(() => {
      const replies = ["Oke, saya cek dulu ya!", "Barang masih ada kok, ready!", "Bisa nego sedikit 😊", "Aman, kondisi bagus!", "Silakan transfer ya, saya segera kirim."];
      const reply = { from: activeChat, text: replies[Math.floor(Math.random() * replies.length)], time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) };
      setMessages(prev => ({ ...prev, [activeChat]: [...(prev[activeChat] || []), reply] }));
    }, 1000);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 200, display: "flex", justifyContent: "flex-end" }}>
      <div style={{ background: "var(--surface)", width: "100%", maxWidth: 380, height: "100%", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar name={activeChat} size={36} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>{activeChat}</div>
            <div style={{ fontSize: 12, color: "var(--accent)" }}>● Online</div>
          </div>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 12px", fontWeight: 600, color: "var(--muted)" }}>✕</button>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
          {chatMessages.map((m, i) => {
            const isMe = m.from === "Saya";
            return (
              <div key={i} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", gap: 8, alignItems: "flex-end" }}>
                {!isMe && <Avatar name={m.from} size={24} />}
                <div style={{ maxWidth: "75%" }}>
                  <div style={{ background: isMe ? "var(--accent)" : "var(--bg)", color: isMe ? "#fff" : "var(--text)", borderRadius: isMe ? "14px 14px 4px 14px" : "14px 14px 14px 4px", padding: "10px 14px", fontSize: 13, lineHeight: 1.5 }}>{m.text}</div>
                  <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3, textAlign: isMe ? "right" : "left" }}>{m.time}</div>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", gap: 10 }}>
          <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Tulis pesan..." style={{ flex: 1, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 13 }} />
          <button onClick={send} style={{ background: "var(--accent)", color: "#fff", borderRadius: 10, padding: "10px 16px", fontWeight: 700 }}>Kirim</button>
        </div>
      </div>
    </div>
  );
}

function SellModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({ title: "", price: "", category: "Elektronik", condition: "Baru", location: "", desc: "", image: "📦" });
  const emojis = ["📦","📱","💻","👟","👗","🏍️","🛋️","🏸","📚","🎮","🎸","🖥️"];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const submit = () => {
    if (!form.title || !form.price || !form.location) return alert("Lengkapi semua field!");
    onSubmit({ ...form, price: parseInt(form.price.replace(/\D/g, "")), id: Date.now(), seller: "Saya", rating: 5.0, sold: 0 });
    onClose();
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", width: "100%", maxWidth: 480, padding: 28, boxShadow: "var(--shadow-lg)", maxHeight: "90vh", overflow: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>📸 Jual Barang</div>
          <button onClick={onClose} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "4px 12px", fontWeight: 600, color: "var(--muted)" }}>✕</button>
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>PILIH IKON BARANG</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {emojis.map(e => <button key={e} onClick={() => set("image", e)} style={{ fontSize: 24, background: form.image === e ? "var(--accent-light)" : "var(--bg)", border: form.image === e ? "2px solid var(--accent)" : "1px solid var(--border)", borderRadius: 10, padding: "6px 10px", cursor: "pointer" }}>{e}</button>)}
          </div>
        </div>
        {[["Nama Barang", "title", "text", "Contoh: iPhone 14 Pro 256GB"], ["Harga (Rp)", "price", "number", "Contoh: 9500000"], ["Lokasi", "location", "text", "Contoh: Jakarta Selatan"]].map(([label, key, type, ph]) => (
          <div key={key} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>{label.toUpperCase()}</div>
            <input value={form[key]} onChange={e => set(key, e.target.value)} placeholder={ph} type={type} style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 14 }} />
          </div>
        ))}
        <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>KATEGORI</div>
            <select value={form.category} onChange={e => set("category", e.target.value)} style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 14 }}>
              {CATEGORIES.filter(c => c !== "Semua").map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>KONDISI</div>
            <select value={form.condition} onChange={e => set("condition", e.target.value)} style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 14 }}>
              <option>Baru</option><option>Bekas</option>
            </select>
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>DESKRIPSI</div>
          <textarea value={form.desc} onChange={e => set("desc", e.target.value)} placeholder="Jelaskan kondisi, kelengkapan, dll." rows={3} style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "10px 14px", fontSize: 14, resize: "vertical" }} />
        </div>
        <button onClick={submit} style={{ width: "100%", background: "var(--accent)", color: "#fff", borderRadius: 12, padding: "13px 0", fontWeight: 700, fontSize: 15 }}>Pasang Iklan Sekarang</button>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────
export default function App() {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [sort, setSort] = useState("default");
  const [cart, setCart] = useState([]);
  const [compareList, setCompareList] = useState([]);
  const [modal, setModal] = useState(null); // "product" | "cart" | "chat" | "sell" | "compare" | "checkout"
  const [activeProduct, setActiveProduct] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState(MESSAGES_INIT);
  const [showSimilar, setShowSimilar] = useState(null);

  const filtered = products.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.seller.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "Semua" || p.category === category;
    return matchSearch && matchCat;
  }).sort((a, b) => {
    if (sort === "price_asc") return a.price - b.price;
    if (sort === "price_desc") return b.price - a.price;
    if (sort === "rating") return b.rating - a.rating;
    return 0;
  });

  const similarGroups = groupBySimilar(filtered);

  const addCart = (p) => {
    if (!cart.some(c => c.id === p.id)) setCart(c => [...c, p]);
  };
  const removeCart = (i) => setCart(c => c.filter((_, idx) => idx !== i));
  const inCart = (p) => cart.some(c => c.id === p.id);

  const addCompare = (p) => {
    if (compareList.some(c => c.id === p.id)) {
      setCompareList(l => l.filter(c => c.id !== p.id));
    } else if (compareList.length < 3) {
      setCompareList(l => [...l, p]);
    } else {
      alert("Maksimal 3 produk untuk dibandingkan");
    }
  };

  const openChat = (p) => {
    setActiveChat(p.seller);
    if (!messages[p.seller]) setMessages(m => ({ ...m, [p.seller]: [{ from: p.seller, text: `Halo! Ada yang bisa saya bantu mengenai ${p.title}?`, time: "Sekarang" }] }));
    setModal("chat");
  };

  // Group similar products for price comparison hint
  const getSimilarCount = (p) => {
    const key = p.title.toLowerCase();
    return (similarGroups[key] || []).length;
  };

  return (
    <>
      <style>{CSS}</style>

      {/* HEADER */}
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ fontWeight: 800, fontSize: 20, letterSpacing: "-0.5px", color: "var(--text)" }}>
            <span style={{ color: "var(--accent)" }}>pasar</span>ku
          </div>
          <div style={{ flex: 1, position: "relative" }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari barang, penjual..." style={{ width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 16px 10px 40px", fontSize: 14 }} />
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>🔍</span>
          </div>
          <button onClick={() => setModal("sell")} style={{ background: "var(--accent)", color: "#fff", borderRadius: 12, padding: "10px 18px", fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" }}>+ Jual</button>
          <button onClick={() => setModal("cart")} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 16px", fontSize: 14, position: "relative" }}>
            🛒 {cart.length > 0 && <span style={{ position: "absolute", top: -6, right: -6, background: "var(--danger)", color: "#fff", borderRadius: 99, fontSize: 10, fontWeight: 700, padding: "1px 6px" }}>{cart.length}</span>}
          </button>
        </div>
      </div>

      {/* FILTERS */}
      <div style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "10px 20px", display: "flex", gap: 10, alignItems: "center", overflowX: "auto" }}>
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)} style={{ background: category === c ? "var(--accent)" : "var(--bg)", color: category === c ? "#fff" : "var(--text)", border: "1px solid " + (category === c ? "var(--accent)" : "var(--border)"), borderRadius: 99, padding: "6px 16px", fontSize: 13, fontWeight: 500, whiteSpace: "nowrap" }}>{c}</button>
          ))}
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>Urutkan:</span>
            <select value={sort} onChange={e => setSort(e.target.value)} style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 12px", fontSize: 13, cursor: "pointer" }}>
              <option value="default">Terpopuler</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
              <option value="rating">Rating Terbaik</option>
            </select>
          </div>
        </div>
      </div>

      {/* SIMILAR ITEMS ALERT */}
      {Object.entries(similarGroups).filter(([, v]) => v.length > 1).length > 0 && (
        <div style={{ maxWidth: 1100, margin: "16px auto 0", padding: "0 20px" }}>
          <div style={{ background: "var(--warn-light)", border: "1px solid #F5CBA7", borderRadius: 12, padding: "12px 16px", fontSize: 13, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", gap: 8 }}>
            <span style={{ color: "var(--warn)", fontWeight: 700 }}>💡 Ada barang serupa!</span>
            <span style={{ color: "var(--text)" }}>Beberapa barang tersedia dari penjual berbeda dengan harga berbeda. Gunakan tombol <strong>Bandingkan</strong> untuk membandingkan harga terbaik!</span>
          </div>
        </div>
      )}

      {/* PRODUCTS GRID */}
      <div style={{ maxWidth: 1100, margin: "20px auto 120px", padding: "0 20px" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>{filtered.length} barang ditemukan</div>
        {filtered.length === 0 && <div style={{ textAlign: "center", padding: 60, color: "var(--muted)", fontSize: 16 }}>😔 Tidak ada barang ditemukan</div>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
          {filtered.map(p => (
            <div key={p.id} style={{ position: "relative" }}>
              {getSimilarCount(p) > 1 && (
                <div style={{ position: "absolute", top: -8, right: -8, zIndex: 10, background: "var(--warn)", color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 99, padding: "2px 8px" }}>
                  {getSimilarCount(p)} penjual
                </div>
              )}
              <ProductCard product={p} onView={p => { setActiveProduct(p); setModal("product"); }} onChat={openChat} onAddCart={addCart} inCart={inCart(p)} compareList={compareList} onCompare={addCompare} />
            </div>
          ))}
        </div>
      </div>

      {/* COMPARE BAR */}
      <CompareBar list={compareList} onRemove={id => setCompareList(l => l.filter(p => p.id !== id))} onClear={() => setCompareList([])} onOpenCompare={() => setModal("compare")} />

      {/* MODALS */}
      {modal === "product" && activeProduct && <ProductModal product={activeProduct} onClose={() => setModal(null)} onChat={openChat} onAddCart={addCart} inCart={inCart(activeProduct)} />}
      {modal === "cart" && <CartDrawer cart={cart} onClose={() => setModal(null)} onRemove={removeCart} onCheckout={() => { setCart([]); setModal("checkout"); }} />}
      {modal === "chat" && activeChat && <ChatDrawer onClose={() => setModal(null)} activeChat={activeChat} messages={messages} setMessages={setMessages} />}
      {modal === "sell" && <SellModal onClose={() => setModal(null)} onSubmit={p => setProducts(prev => [p, ...prev])} />}
      {modal === "compare" && compareList.length >= 2 && <CompareModal list={compareList} onClose={() => setModal(null)} />}
      {modal === "checkout" && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--surface)", borderRadius: "var(--radius)", padding: 40, textAlign: "center", maxWidth: 340, boxShadow: "var(--shadow-lg)" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Pesanan Berhasil!</div>
            <div style={{ color: "var(--muted)", fontSize: 14, marginBottom: 24 }}>Terima kasih sudah berbelanja di Pasarku. Penjual akan segera menghubungi kamu.</div>
            <button onClick={() => setModal(null)} style={{ background: "var(--accent)", color: "#fff", borderRadius: 12, padding: "12px 32px", fontWeight: 700, fontSize: 15 }}>Kembali Belanja</button>
          </div>
        </div>
      )}
    </>
  );
}
