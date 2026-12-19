-- Step: Persistent per-user cart_items and wishlist_items tables with RLS
-- Run this file once in the Supabase Dashboard -> SQL Editor.

-- ---------------------------------------------------------------------------
-- 1. Tables & Indexes
-- ---------------------------------------------------------------------------

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_cart_items_user_created
  on public.cart_items (user_id, created_at);

create index if not exists idx_cart_items_product_id
  on public.cart_items (product_id);

create index if not exists idx_wishlist_items_user_created
  on public.wishlist_items (user_id, created_at);

create index if not exists idx_wishlist_items_product_id
  on public.wishlist_items (product_id);

drop trigger if exists set_cart_items_updated_at on public.cart_items;
create trigger set_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Explicit Data API Privileges (Least-Privilege GRANTs)
-- ---------------------------------------------------------------------------

revoke all on public.cart_items from public, anon, authenticated, service_role;
revoke all on public.wishlist_items from public, anon, authenticated, service_role;

grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, delete on public.wishlist_items to authenticated;

grant select, insert, update, delete on public.cart_items to service_role;
grant select, insert, delete on public.wishlist_items to service_role;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security (Users manage only their own rows)
-- ---------------------------------------------------------------------------

alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;

drop policy if exists cart_items_select_own on public.cart_items;
create policy cart_items_select_own
  on public.cart_items
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists cart_items_insert_own on public.cart_items;
create policy cart_items_insert_own
  on public.cart_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists cart_items_update_own on public.cart_items;
create policy cart_items_update_own
  on public.cart_items
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists cart_items_delete_own on public.cart_items;
create policy cart_items_delete_own
  on public.cart_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists wishlist_items_select_own on public.wishlist_items;
create policy wishlist_items_select_own
  on public.wishlist_items
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists wishlist_items_insert_own on public.wishlist_items;
create policy wishlist_items_insert_own
  on public.wishlist_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists wishlist_items_delete_own on public.wishlist_items;
create policy wishlist_items_delete_own
  on public.wishlist_items
  for delete
  to authenticated
  using (auth.uid() = user_id);
