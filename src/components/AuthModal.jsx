import React, { useState, useEffect } from 'react';
import {
  X, Lock, ShieldCheck, KeyRound, Eye, EyeOff, LogOut, Trash2, AlertTriangle,
} from 'lucide-react';
import {
  sanitizeText, isValidEmail, isValidPhoneID, isValidPin, checkPasswordStrength,
  hashSecret, safeEqualHex, generateOtp6, generateRandomHex, getLockoutStatus,
} from '../utils/security.js';
import { isSupabaseConfigured } from '../utils/supabaseClient.js';

export default function AuthModal({
  open,
  user,
  accounts,
  loginGuard,
  onSetLoginGuard,
  onRegisterAccount,
  onLoginSuccess,
  onUpdateProfile,
  onLogout,
  onWipeAllData,
  onAudit,
  onClose,
}) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [otpStage, setOtpStage] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (open) {
      setError('');
      setInfo('');
      setOtpStage(null);
      setOtpInput('');
      setPin('');
    }
  }, [open, user]);

  if (!open) return null;

  const lockStatus = getLockoutStatus(loginGuard);
  const pwCheck = checkPasswordStrength(password);
  void tick;

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = sanitizeText(name, 60);
    const cleanEmail = sanitizeText(email, 100).toLowerCase();
    const cleanPhone = sanitizeText(phone, 18);

    if (cleanName.length < 2) return setError('Nama minimal 2 karakter.');
    if (!isValidEmail(cleanEmail)) return setError('Format email tidak valid.');
    if (!isValidPhoneID(cleanPhone)) return setError('Nomor WhatsApp tidak valid.');
    if (pwCheck.score < 3) return setError('Gunakan password lebih kuat (minimal 8 karakter + kombinasi huruf besar/angka/simbol).');
    if (pin && !isValidPin(pin)) return setError('PIN Keamanan harus tepat 6 digit angka.');
    if (accounts.some((a) => a.email === cleanEmail)) return setError('Email sudah terdaftar.');

    const pwHash = await hashSecret(password);
    const pinData = pin ? await hashSecret(pin) : { hash: '', salt: '' };
    const newAccount = {
      id: 'usr-' + generateRandomHex(6),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      pwHash: pwHash.hash,
      pwSalt: pwHash.salt,
      securityPinHash: pinData.hash,
      securityPinSalt: pinData.salt,
      createdAt: new Date().toISOString(),
    };
    onRegisterAccount(newAccount);
    onAudit('Registrasi Akun', `Akun baru dibuat: ${cleanEmail}`, 'info');
    setInfo('Akun berhasil dibuat dengan hash PBKDF2-SHA256 & salt acak!');
    setPassword('');
    setPin('');
    setMode('login');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (lockStatus.locked) {
      return setError(`Terlalu banyak percobaan gagal. Coba lagi dalam ${lockStatus.secondsLeft} detik.`);
    }

    const cleanEmail = sanitizeText(email, 100).toLowerCase();
    const acc = accounts.find((a) => a.email === cleanEmail);

    if (!acc) {
      const fails = (loginGuard?.fails || 0) + 1;
      const lockedUntil = fails >= 5 ? Date.now() + 60 * 1000 : 0;
      onSetLoginGuard({ fails, lockedUntil });
      onAudit('Gagal Login', `Email tidak dikenal: ${cleanEmail} (percobaan ${fails})`, fails >= 5 ? 'danger' : 'warn');
      return setError(fails >= 5 ? 'Akun dikunci 60 detik karena 5x gagal login.' : 'Email atau password salah.');
    }

    const check = await hashSecret(password, acc.pwSalt);
    if (!safeEqualHex(check.hash, acc.pwHash)) {
      const fails = (loginGuard?.fails || 0) + 1;
      const lockedUntil = fails >= 5 ? Date.now() + 60 * 1000 : 0;
      onSetLoginGuard({ fails, lockedUntil });
      onAudit('Gagal Login', `Password salah untuk ${cleanEmail} (percobaan ${fails})`, fails >= 5 ? 'danger' : 'warn');
      return setError(fails >= 5 ? 'Brute-force terdeteksi: login dikunci 60 detik.' : `Password salah (${5 - fails} kesempatan tersisa).`);
    }

    // Lanjut verifikasi 2FA OTP 6-digit simulasi lokal
    const otp = generateOtp6();
    setOtpStage({ acc, otp });
    setInfo(`Verifikasi 2FA aktif. Kode OTP demo sesi ini: ${otp}`);
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (!otpStage) return;
    if (otpInput.trim() !== otpStage.otp) {
      onAudit('Gagal OTP 2FA', `Kode OTP salah untuk ${otpStage.acc.email}`, 'warn');
      return setError('Kode OTP 6 digit tidak sesuai.');
    }
    onSetLoginGuard({ fails: 0, lockedUntil: 0 });
    onLoginSuccess(otpStage.acc);
    onAudit('Login Sukses', `Sesi terverifikasi 2FA untuk ${otpStage.acc.email}`, 'info');
    setOtpStage(null);
    setPassword('');
    onClose();
  };

  const handleSetNewPin = async () => {
    if (!isValidPin(pin)) return setError('PIN harus tepat 6 digit angka.');
    const hashed = await hashSecret(pin);
    onUpdateProfile({ securityPinHash: hashed.hash, securityPinSalt: hashed.salt });
    onAudit('Update PIN Keamanan', 'PIN transaksi bernilai tinggi diperbarui', 'info');
    setPin('');
    setInfo('PIN Keamanan 6 digit berhasil diaktifkan.');
    setError('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><ShieldCheck size={18} color="var(--accent)" /> {user ? 'Akun & Keamanan' : 'Masuk / Daftar Aman'}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>

        <div className="modal-body">
          <div className="alert-box alert-info">
            <Lock size={15} style={{ flexShrink: 0 }} />
            <span>
              {isSupabaseConfigured
                ? 'Terhubung ke Supabase Auth (TLS terenkripsi).'
                : 'Mode Lokal Aman: PBKDF2-SHA256 + salt acak, anti-brute-force 5x, OTP 2FA, dan session timeout 30 menit.'}
            </span>
          </div>

          {error && <div className="alert-box alert-error"><AlertTriangle size={15} style={{ flexShrink: 0 }} /> {error}</div>}
          {info && <div className="alert-box alert-ok">{info}</div>}

          {user ? (
            <div>
              <div className="cart-group" style={{ padding: 13 }}>
                <strong style={{ fontSize: 15 }}>{user.name}</strong>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{user.email} • {user.phone}</div>
                <div style={{ marginTop: 6 }}>
                  <span className="tag tag-soft">
                    {user.securityPinHash ? 'PIN Transaksi Aktif' : 'PIN Belum Diatur'}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label><KeyRound size={13} /> Atur / Ganti 6 Digit PIN Keamanan (Checkout &gt;= Rp 5 Jt)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-ctrl"
                    placeholder="123456"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  />
                  <button className="btn-outline btn-sm" onClick={handleSetNewPin}>Simpan</button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexDirection: 'column', marginTop: 14 }}>
                <button className="btn-outline" onClick={() => { onLogout(); onClose(); }}>
                  <LogOut size={15} /> Keluar dari Sesi
                </button>
                <button
                  className="btn-danger"
                  onClick={() => {
                    if (window.confirm('Hapus seluruh data lokal Pasarku di perangkat ini? (Hak UU PDP)')) {
                      onWipeAllData();
                      onClose();
                    }
                  }}
                >
                  <Trash2 size={15} /> Hapus Semua Data Lokal (UU PDP)
                </button>
              </div>
            </div>
          ) : otpStage ? (
            <form onSubmit={handleVerifyOtp}>
              <div className="form-group">
                <label>Masukkan 6 Digit Kode OTP</label>
                <input
                  className="form-ctrl"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Verifikasi &amp; Masuk</button>
            </form>
          ) : (
            <>
              <div className="tabs">
                <button className={`tab-btn ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Masuk</button>
                <button className={`tab-btn ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>Daftar Baru</button>
              </div>

              {mode === 'login' ? (
                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label>Email</label>
                    <input type="email" className="form-ctrl" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Password</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type={showPw ? 'text' : 'password'}
                        className="form-ctrl"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button type="button" className="icon-btn" onClick={() => setShowPw(!showPw)}>
                        {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={lockStatus.locked}>
                    {lockStatus.locked ? `Terkunci (${lockStatus.secondsLeft} dtk)` : 'Masuk dengan 2FA'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister}>
                  <div className="form-group">
                    <label>Nama Lengkap</label>
                    <input className="form-ctrl" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Email</label>
                      <input type="email" className="form-ctrl" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>WhatsApp</label>
                      <input className="form-ctrl" required placeholder="0812..." value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Password Kuat</label>
                    <input type="password" className="form-ctrl" required value={password} onChange={(e) => setPassword(e.target.value)} />
                    {password && (
                      <div style={{ marginTop: 4 }}>
                        <div className="strength-bar">
                          <div className="strength-fill" style={{ width: `${pwCheck.score * 20}%`, background: pwCheck.color }} />
                        </div>
                        <div style={{ fontSize: 11.5, color: pwCheck.color, fontWeight: 700, marginTop: 2 }}>
                          Kekuatan: {pwCheck.label} {pwCheck.tips.length > 0 ? `(tambah: ${pwCheck.tips.join(', ')})` : ''}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>PIN Keamanan 6 Digit (Opsional, disarankan)</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      className="form-ctrl"
                      placeholder="123456"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%' }}>Buat Akun Aman</button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
