export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}>
              pasar<span>ku</span>
            </div>
            <p>
              Platform marketplace modern untuk jual beli barang baru maupun bekas
              dengan fitur perbandingan harga otomatis antar penjual.
            </p>
          </div>
          <div>
            <h4>Bantuan</h4>
            <ul>
              <li>Cara Berbelanja</li>
              <li>Cara Jual Barang</li>
              <li>Keamanan Transaksi</li>
            </ul>
          </div>
          <div>
            <h4>Kategori Populer</h4>
            <ul>
              <li>Elektronik & Gadget</li>
              <li>Fashion & Sepatu</li>
              <li>Rumah & Furnitur</li>
            </ul>
          </div>
          <div>
            <h4>Tentang Pasarku</h4>
            <ul>
              <li>Tentang Kami</li>
              <li>Syarat & Ketentuan</li>
              <li>Kebijakan Privasi</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} Pasarku. Dibuat dengan React + Vite.
        </div>
      </div>
    </footer>
  );
}
