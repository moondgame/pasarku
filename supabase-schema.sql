-- ============================================================
-- PASARKU v4 — SKEMA DATABASE SUPABASE + KEAMANAN RLS KETAT
-- Jalankan seluruh script ini di SQL Editor Supabase
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES (Sinkron dengan auth.users — role tidak bisa dinaikkan user sendiri!)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  phone text check (phone is null or phone ~ '^(\+62|62|0)8[1-9][0-9]{7,12}$'),
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users insert own buyer profile" on public.profiles
  for insert with check (auth.uid() = id and role = 'buyer');

create policy "Users update own safe fields" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- 2. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  slug text unique not null,
  name text not null check (char_length(name) between 3 and 140),
  category text not null,
  condition text not null check (condition in ('Baru', 'Bekas')),
  description text not null default '' check (char_length(description) <= 3000),
  image_url text not null check (image_url ~ '^https://'),
  original_price bigint not null default 0 check (original_price >= 0),
  is_flash_sale boolean not null default false,
  is_mall boolean not null default false,
  free_shipping boolean not null default false,
  cod boolean not null default false,
  specs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Public read products" on public.products for select using (true);
create policy "Auth insert own products" on public.products
  for insert with check (auth.uid() = owner_id);
create policy "Owner update own products" on public.products
  for update using (auth.uid() = owner_id);
create policy "Owner delete own products" on public.products
  for delete using (auth.uid() = owner_id);

-- 3. OFFERS (Multi-penjual per produk)
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_name text not null check (char_length(seller_name) between 2 and 60),
  city text not null,
  price bigint not null check (price > 0 and price <= 1000000000),
  stock integer not null default 0 check (stock >= 0),
  rating numeric(2,1) not null default 5.0 check (rating between 1.0 and 5.0),
  sold integer not null default 0 check (sold >= 0),
  created_at timestamptz not null default now()
);

alter table public.offers enable row level security;

create policy "Public read offers" on public.offers for select using (true);
create policy "Seller manage own offers" on public.offers
  for all using (auth.uid() = seller_id) with check (auth.uid() = seller_id);

-- 4. ORDERS (HANYA server/service_role yang boleh ubah status pembayaran!)
create table if not exists public.orders (
  id text primary key,
  buyer_id uuid not null references auth.users(id) on delete restrict,
  subtotal bigint not null check (subtotal >= 0),
  shipping_cost bigint not null check (shipping_cost >= 0),
  insurance_fee bigint not null default 0 check (insurance_fee >= 0),
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  total bigint not null check (total >= 0),
  shipping_method text not null,
  payment_method text not null check (payment_method in ('qris', 'va', 'cod', 'card')),
  status text not null default 'Menunggu Pembayaran' check (status in (
    'Menunggu Pembayaran', 'Diproses Penjual', 'Diproses Penjual (COD)',
    'Dikirim', 'Selesai', 'Dibatalkan', 'Pengajuan Retur'
  )),
  tracking_number text,
  address text not null,
  phone text not null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Buyers read own orders" on public.orders
  for select using (auth.uid() = buyer_id);
-- Tidak ada policy INSERT/UPDATE langsung dari anon/authenticated agar total & status tidak bisa dipalsukan dari browser!
-- Semua pembuatan/pembayaran order wajib melalui Serverless API menggunakan SERVICE_ROLE_KEY.

-- 5. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  product_name text not null,
  variant text not null default 'Standar',
  unit_price bigint not null check (unit_price > 0),
  qty integer not null check (qty > 0 and qty <= 50)
);

alter table public.order_items enable row level security;

create policy "Buyers read own order items" on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid())
  );

-- 6. REVIEWS
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 3 and 1000),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

create policy "Public read reviews" on public.reviews for select using (true);
create policy "Auth insert own review" on public.reviews
  for insert with check (auth.uid() = user_id);
create policy "Owner delete own review" on public.reviews
  for delete using (auth.uid() = user_id);

-- 7. AUDIT LOGS (Append-only untuk investigasi keamanan)
create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;
create policy "Admin read audit logs" on public.audit_logs
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- 8. INDEX PERFORMA
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_offers_product_price on public.offers(product_id, price);
create index if not exists idx_orders_buyer_created on public.orders(buyer_id, created_at desc);
create index if not exists idx_reviews_product on public.reviews(product_id, created_at desc);
