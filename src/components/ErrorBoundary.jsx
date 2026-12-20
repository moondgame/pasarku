import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ maxWidth: 520, paddingTop: 80, textAlign: 'center' }}>
          <div className="empty-state">
            <AlertTriangle size={36} color="#DC2626" style={{ marginBottom: 10 }} />
            <h2 style={{ marginBottom: 8 }}>Terjadi Kendala Tampilan</h2>
            <p style={{ fontSize: 13.5, marginBottom: 16 }}>
              Halaman dihentikan sementara untuk menjaga keamanan data. Coba muat ulang halaman.
            </p>
            <button className="btn-primary" onClick={() => window.location.reload()}>
              <RefreshCw size={15} /> Muat Ulang Pasarku
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
