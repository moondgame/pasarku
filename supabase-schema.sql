-- ============================================================
-- QRISku Pro - Skema Database Supabase (PostgreSQL)
-- Jalankan seluruh isi file ini di: Supabase Dashboard > SQL Editor > Run
-- ============================================================

-- 1. Tabel Pengaturan Toko & Rekening Bank
CREATE TABLE IF NOT EXISTS public.store_settings (
    id                  INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    merchant_name       TEXT NOT NULL DEFAULT 'QRISku Pro Store',
    merchant_city       TEXT NOT NULL DEFAULT 'DENPASAR',
    nmid                TEXT DEFAULT '',
    static_qris         TEXT DEFAULT '',
    gateway_mode        TEXT NOT NULL DEFAULT 'demo' CHECK (gateway_mode IN ('demo', 'midtrans', 'xendit')),
    bank_type           TEXT NOT NULL DEFAULT 'digital' CHECK (bank_type IN ('konvensional', 'digital')),
    bank_name           TEXT NOT NULL DEFAULT 'SeaBank',
    bank_account_no     TEXT DEFAULT '',
    bank_account_holder TEXT DEFAULT '',
    fee_percent         NUMERIC(5,2) NOT NULL DEFAULT 0.70,
    receipt_footer      TEXT DEFAULT 'Terima kasih atas kunjungan & pembayaran Anda!',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed baris pengaturan default
INSERT INTO public.store_settings (id, merchant_name, merchant_city, gateway_mode, bank_type, bank_name, fee_percent)
VALUES (1, 'QRISku Pro Store', 'DENPASAR', 'demo', 'digital', 'SeaBank', 0.70)
ON CONFLICT (id) DO NOTHING;

-- 2. Tabel Pengguna Aplikasi (Admin & Kasir)
CREATE TABLE IF NOT EXISTS public.app_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        TEXT UNIQUE NOT NULL,
    full_name       TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'kasir' CHECK (role IN ('admin', 'kasir')),
    password_hash   TEXT NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed akun default (Password: admin = 'admin123', kasir = 'kasir123')
-- SHA-256('qrisku_v1:' + password)
-- WAJIB segera ganti password melalui Admin Panel setelah login pertama!
INSERT INTO public.app_users (username, full_name, role, password_hash, is_active)
VALUES
    ('admin', 'Administrator Utama', 'admin', '53887a7217de99f581ef81348dd207088b09e59f7d5167687e8acb2d18d59d82', TRUE),
    ('kasir', 'Kasir 1', 'kasir', 'ab8a55ac269f5c0348f046369f528c99e6020f2d9655c55e7ef485f349ce6869', TRUE)
ON CONFLICT (username) DO NOTHING;

-- 3. Tabel Transaksi QRIS
CREATE TABLE IF NOT EXISTS public.transactions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            TEXT UNIQUE NOT NULL,
    amount              BIGINT NOT NULL CHECK (amount > 0),
    fee_amount          BIGINT NOT NULL DEFAULT 0,
    net_amount          BIGINT NOT NULL DEFAULT 0,
    customer_name       TEXT DEFAULT '',
    notes               TEXT DEFAULT '',
    items               JSONB NOT NULL DEFAULT '[]'::jsonb,
    payment_method      TEXT NOT NULL DEFAULT 'QRIS',
    gateway_provider    TEXT NOT NULL DEFAULT 'demo',
    gateway_ref         TEXT DEFAULT '',
    qr_string           TEXT DEFAULT '',
    qr_image_url        TEXT DEFAULT '',
    status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'refunded')),
    cashier_username    TEXT DEFAULT 'kasir',
    bank_target         TEXT DEFAULT '',
    paid_at             TIMESTAMPTZ,
    expires_at          TIMESTAMPTZ,
    raw_webhook         JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON public.transactions (order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions (status);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON public.transactions (created_at DESC);

-- 4. Tabel Audit Log Admin & Webhook
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id          BIGSERIAL PRIMARY KEY,
    actor       TEXT NOT NULL DEFAULT 'system',
    action      TEXT NOT NULL,
    details     TEXT DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- 5. Trigger otomatis untuk kolom updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
    BEFORE UPDATE ON public.store_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
    BEFORE UPDATE ON public.transactions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Row Level Security (RLS)
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Catatan Keamanan Penting:
-- Policy di bawah ini memudahkan sinkronisasi awal frontend (anon key) saat testing/setup.
-- Sebelum dipakai untuk produksi publik dengan banyak cabang/pelanggan, sangat disarankan
-- memindahkan autentikasi ke Supabase Auth dan membatasi policy hanya untuk role 'authenticated'
-- serta menggunakan service_role key khusus di backend Vercel (/api/*).

DROP POLICY IF EXISTS "allow_anon_store_settings" ON public.store_settings;
CREATE POLICY "allow_anon_store_settings" ON public.store_settings
    FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_anon_app_users" ON public.app_users;
CREATE POLICY "allow_anon_app_users" ON public.app_users
    FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_anon_transactions" ON public.transactions;
CREATE POLICY "allow_anon_transactions" ON public.transactions
    FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "allow_anon_audit_logs" ON public.audit_logs;
CREATE POLICY "allow_anon_audit_logs" ON public.audit_logs
    FOR ALL USING (true) WITH CHECK (true);

-- Aktifkan Realtime (opsional) untuk update status transaksi otomatis di dashboard
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
