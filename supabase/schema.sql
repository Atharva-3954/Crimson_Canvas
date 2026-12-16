-- Crimson Canvas Database Schema & Row Level Security
-- Money is stored as integer INR paise (1 INR = 100 paise).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  category text not null,
  price_paise integer not null check (price_paise >= 0),
  medium text,
  dimensions text,
  stock integer not null default 1 check (stock >= 0),
  image_path text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed_paise')),
  discount_value integer not null check (
    discount_value > 0
    and (discount_type <> 'percent' or discount_value <= 100)
  ),
  min_order_paise integer not null default 0 check (min_order_paise >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  shipping_address text not null,
  coupon_id uuid references public.coupons (id) on delete set null,
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'pending' check (
    status in ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')
  ),
  payment_provider text not null default 'razorpay_test',
  payment_order_id text,
  payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  -- Preserve order history if a product is ever deleted:
  product_id uuid references public.products (id) on delete set null,
  product_title text not null,
  -- Snapshot price at the time of purchase:
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0),
  line_total_paise integer not null check (line_total_paise >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  product_id uuid references public.products (id) on delete cascade,
  reviewer_name text not null,
  reviewer_role text,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  phone text,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_products_active_category
  on public.products (is_active, category);

create index if not exists idx_orders_user_created
  on public.orders (user_id, created_at desc);

create index if not exists idx_order_items_order_id
  on public.order_items (order_id);

create index if not exists idx_reviews_approved_product
  on public.reviews (is_approved, product_id);

-- ---------------------------------------------------------------------------
-- 2. Helper Functions & Triggers
-- ---------------------------------------------------------------------------

-- Fixed search_path + SECURITY DEFINER avoids recursive RLS policies on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- New signups always receive role 'customer'; never trust user metadata for roles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Block app users (anon/authenticated) from changing profile.role, while still
-- allowing promotion from the Supabase SQL Editor (postgres/supabase_admin) or service_role.
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if current_user in ('anon', 'authenticated') and not public.is_admin() then
      raise exception 'You are not allowed to change profile role.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists prevent_profiles_role_change on public.profiles;
create trigger prevent_profiles_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

drop trigger if exists set_coupons_updated_at on public.coupons;
create trigger set_coupons_updated_at
  before update on public.coupons
  for each row execute function public.handle_updated_at();

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

drop trigger if exists set_reviews_updated_at on public.reviews;
create trigger set_reviews_updated_at
  before update on public.reviews
  for each row execute function public.handle_updated_at();

drop trigger if exists set_messages_updated_at on public.messages;
create trigger set_messages_updated_at
  before update on public.messages
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Explicit Data API Privileges (Least-Privilege GRANTs)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on public.profiles from public, anon, authenticated, service_role;
revoke all on public.products from public, anon, authenticated, service_role;
revoke all on public.coupons from public, anon, authenticated, service_role;
revoke all on public.orders from public, anon, authenticated, service_role;
revoke all on public.order_items from public, anon, authenticated, service_role;
revoke all on public.reviews from public, anon, authenticated, service_role;
revoke all on public.messages from public, anon, authenticated, service_role;

-- anon: public read on active products and approved reviews only
grant select on public.products to anon;
grant select on public.reviews to anon;

-- authenticated: minimum table privileges needed (no INSERT on orders, order_items, or messages)
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
grant select, update, delete on public.orders to authenticated;
grant select, update, delete on public.order_items to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, update, delete on public.messages to authenticated;

-- service_role: full server-side access (orders, order_items, messages, coupon validation)
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.products to service_role;
grant select, insert, update, delete on public.coupons to service_role;
grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update, delete on public.reviews to service_role;
grant select, insert, update, delete on public.messages to service_role;

-- Function execution permissions
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_updated_at() from public, anon, authenticated;
revoke all on function public.prevent_profile_role_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.messages enable row level security;

-- profiles
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- products
drop policy if exists products_select_active on public.products;
create policy products_select_active
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists products_select_admin on public.products;
create policy products_select_admin
  on public.products
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists products_insert_admin on public.products;
create policy products_insert_admin
  on public.products
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists products_update_admin on public.products;
create policy products_update_admin
  on public.products
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists products_delete_admin on public.products;
create policy products_delete_admin
  on public.products
  for delete
  to authenticated
  using (public.is_admin());

-- coupons (never publicly readable; admins manage via RLS, checkout validates on server)
drop policy if exists coupons_admin_all on public.coupons;
create policy coupons_admin_all
  on public.coupons
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- orders (created only by server code using service_role)
drop policy if exists orders_select_own on public.orders;
create policy orders_select_own
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists orders_select_admin on public.orders;
create policy orders_select_admin
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists orders_update_admin on public.orders;
create policy orders_update_admin
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists orders_delete_admin on public.orders;
create policy orders_delete_admin
  on public.orders
  for delete
  to authenticated
  using (public.is_admin());

-- order_items (created only by server code using service_role)
drop policy if exists order_items_select_own on public.order_items;
create policy order_items_select_own
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_id
        and o.user_id = auth.uid()
    )
  );

drop policy if exists order_items_select_admin on public.order_items;
create policy order_items_select_admin
  on public.order_items
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists order_items_update_admin on public.order_items;
create policy order_items_update_admin
  on public.order_items
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists order_items_delete_admin on public.order_items;
create policy order_items_delete_admin
  on public.order_items
  for delete
  to authenticated
  using (public.is_admin());

-- reviews
drop policy if exists reviews_select_approved on public.reviews;
create policy reviews_select_approved
  on public.reviews
  for select
  to anon, authenticated
  using (is_approved = true);

drop policy if exists reviews_select_own on public.reviews;
create policy reviews_select_own
  on public.reviews
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists reviews_select_admin on public.reviews;
create policy reviews_select_admin
  on public.reviews
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists reviews_insert_own on public.reviews;
create policy reviews_insert_own
  on public.reviews
  for insert
  to authenticated
  with check (auth.uid() = user_id and is_approved = false);

drop policy if exists reviews_insert_admin on public.reviews;
create policy reviews_insert_admin
  on public.reviews
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists reviews_update_admin on public.reviews;
create policy reviews_update_admin
  on public.reviews
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists reviews_delete_admin on public.reviews;
create policy reviews_delete_admin
  on public.reviews
  for delete
  to authenticated
  using (public.is_admin());

-- messages (created only by server code using service_role)
drop policy if exists messages_select_admin on public.messages;
create policy messages_select_admin
  on public.messages
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists messages_update_admin on public.messages;
create policy messages_update_admin
  on public.messages
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists messages_delete_admin on public.messages;
create policy messages_delete_admin
  on public.messages
  for delete
  to authenticated
  using (public.is_admin());

