import React from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

export default function Footer({ onOpenLegal, onOpenSeller, onOpenChat }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <h4 style={{ color: 'var(--accent)', fontSize: 16 }}>Pasarku v4</h4>
          <p>
            Marketplace modern dengan perbandingan harga antar toko, proteksi pembeli 100%, validasi transaksi server, serta header keamanan web penuh.
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <span className="tag tag-soft"><ShieldCheck size={11} /> HTTPS / HSTS</span>
            <span className="tag tag-soft"><Lock size={11} /> CSP + Anti-XSS</span>
          </div>
        </div>
        <div>
          <h4>Layanan Pembeli</h4>
          <ul>
            <li><button onClick={() => onOpenLegal('Cara Berbelanja')}>Cara Berbelanja</button></li>
            <li><button onClick={() => onOpenLegal('Pengiriman & Kurir')}>Pengiriman &amp; Kurir</button></li>
            <li><button onClick={() => onOpenLegal('Garansi Pembeli 100%')}>Garansi Pembeli 100%</button></li>
            <li><button onClick={onOpenChat}>Chat Customer Service</button></li>
          </ul>
        </div>
        <div>
          <h4>Legal &amp; Keamanan</h4>
          <ul>
            <li><button onClick={() => onOpenLegal('Syarat & Ketentuan')}>Syarat &amp; Ketentuan</button></li>
            <li><button onClick={() => onOpenLegal('Kebijakan Privasi')}>Kebijakan Privasi (UU PDP)</button></li>
            <li><button onClick={() => onOpenLegal('Kebijakan Retur')}>Kebijakan Retur</button></li>
            <li><button onClick={() => onOpenLegal('Keamanan & Pelaporan Celah')}>Keamanan &amp; Lapor Celah</button></li>
            <li><button onClick={onOpenSeller}>Dashboard Penjual &amp; Audit</button></li>
          </ul>
        </div>
        <div>
          <h4>Metode Pembayaran &amp; Kurir</h4>
          <div className="pay-chips">
            <span className="pay-chip">QRIS</span>
            <span className="pay-chip">BCA VA</span>
            <span className="pay-chip">Mandiri VA</span>
            <span className="pay-chip">BRI / BNI</span>
            <span className="pay-chip">COD</span>
            <span className="pay-chip">Visa / Master</span>
          </div>
          <div className="pay-chips">
            <span className="pay-chip">JNE</span>
            <span className="pay-chip">J&amp;T</span>
            <span className="pay-chip">SiCepat</span>
            <span className="pay-chip">Same Day</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Pasarku. Seluruh hak cipta dilindungi.</span>
        <span>Security policy: /.well-known/security.txt</span>
      </div>
    </footer>
  );
}
