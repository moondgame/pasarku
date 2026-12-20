// =========================================================================
// Modul Keamanan Pasarku v4
// CATATAN PENTING: Pertahanan sisi browser membantu mencegah XSS, input jahat,
// brute-force lokal, dan manipulasi tidak sengaja. Pertahanan penuh terhadap
// penyadapan & pembobolan WAJIB memakai HTTPS/TLS, Header HTTP di vercel.json,
// Vercel Serverless API (/api/*), dan Supabase RLS di sisi server.
// =========================================================================

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const STORAGE_PREFIX = 'pasarku_v4_';
const INTEGRITY_SALT = 'PSK4-LOCAL-GUARD-91x';

// Hapus karakter kontrol berbahaya & batasi panjang
export function sanitizeText(value, maxLen = 200) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

// Validasi URL gambar ketat — tolak javascript:, vbscript:, data:text/html, dan http:
export function sanitizeImageUrl(rawUrl, fallback = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function isValidEmail(email) {
  return /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function isValidPhoneID(phone) {
  const digits = String(phone || '').replace(/[\s-]/g, '');
  return /^(\+62|62|0)8[1-9][0-9]{7,12}$/.test(digits);
}

export function isValidPin(pin) {
  return /^\d{6}$/.test(String(pin || '').trim());
}

export function checkPasswordStrength(password) {
  const p = String(password || '');
  let score = 0;
  const tips = [];
  if (p.length >= 8) score += 1; else tips.push('minimal 8 karakter');
  if (p.length >= 12) score += 1;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score += 1; else tips.push('huruf besar & kecil');
  if (/\d/.test(p)) score += 1; else tips.push('angka');
  if (/[^A-Za-z0-9]/.test(p)) score += 1; else tips.push('simbol khusus');

  const label = score <= 1 ? 'Lemah' : score <= 3 ? 'Sedang' : 'Kuat';
  const color = score <= 1 ? '#DC2626' : score <= 3 ? '#D97706' : '#0F6B43';
  return { score, label, color, tips };
}

// Parse JSON aman dari Prototype Pollution
export function safeJsonParse(raw, fallback) {
  try {
    const parsed = JSON.parse(raw, (key, val) => (FORBIDDEN_KEYS.has(key) ? undefined : val));
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

// Checksum cepat untuk mendeteksi manipulasi manual di localStorage
function computeChecksum(payloadStr) {
  let h1 = 0xdeadbeef ^ INTEGRITY_SALT.length;
  let h2 = 0x41c6ce57 ^ INTEGRITY_SALT.length;
  const full = INTEGRITY_SALT + '|' + payloadStr;
  for (let i = 0; i < full.length; i += 1) {
    const ch = full.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function loadProtected(key, fallback, onTamper) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    const envelope = safeJsonParse(raw, null);
    if (!envelope || typeof envelope !== 'object' || !('d' in envelope) || !('s' in envelope)) {
      return fallback;
    }
    const dataStr = JSON.stringify(envelope.d);
    if (computeChecksum(dataStr) !== envelope.s) {
      if (onTamper) onTamper(key);
      return fallback;
    }
    return envelope.d;
  } catch {
    return fallback;
  }
}

export function saveProtected(key, value) {
  try {
    const dataStr = JSON.stringify(value);
    const envelope = { d: value, s: computeChecksum(dataStr), t: Date.now() };
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(envelope));
  } catch {
    // Abaikan quota error agar UI tetap berjalan
  }
}

export function clearAllPasarkuStorage() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('pasarku_'))
    .forEach((k) => localStorage.removeItem(k));
}

// Konversi bytes <-> hex
function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i += 1) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

export function generateRandomHex(byteLen = 16) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function generateOtp6() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1000000).padStart(6, '0');
}

// Hash password menggunakan Web Crypto PBKDF2-SHA256 + salt acak (bukan plaintext!)
export async function hashSecret(secret, existingSaltHex = null) {
  const saltBytes = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(String(secret)), 'PBKDF2', false, ['deriveBits']);
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 120000, hash: 'SHA-256' },
    baseKey,
    256
  );
  return {
    salt: bytesToHex(saltBytes),
    hash: bytesToHex(new Uint8Array(derivedBits)),
  };
}

// Perbandingan constant-time sederhana untuk string hash
export function safeEqualHex(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length || sa.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i += 1) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

// Pelindung brute-force login
export function getLockoutStatus(attemptsState) {
  if (!attemptsState || !attemptsState.lockedUntil) return { locked: false, secondsLeft: 0 };
  const diff = Math.ceil((attemptsState.lockedUntil - Date.now()) / 1000);
  return diff > 0 ? { locked: true, secondsLeft: diff } : { locked: false, secondsLeft: 0 };
}

// Masking data sensitif di UI (nomor WA & alamat)
export function maskPhone(phone) {
  const s = String(phone || '');
  if (s.length < 7) return s;
  return s.slice(0, 4) + '••••' + s.slice(-3);
}

export function createAuditEntry(event, detail, severity = 'info') {
  return {
    id: 'aud-' + Date.now() + '-' + generateRandomHex(3),
    time: new Date().toISOString(),
    event: sanitizeText(event, 80),
    detail: sanitizeText(detail, 240),
    severity,
  };
}
