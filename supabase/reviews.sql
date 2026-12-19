-- Step 11: Customer reviews safety constraints
-- Run this file once in the Supabase Dashboard -> SQL Editor.

-- Preserve approved reviews if a product is ever removed rather than cascading deletes.
alter table public.reviews
  drop constraint if exists reviews_product_id_fkey;

alter table public.reviews
  add constraint reviews_product_id_fkey
  foreign key (product_id)
  references public.products (id)
  on delete set null;

-- Enforce at most one review per signed-in user per product (idempotent).
create unique index if not exists idx_reviews_unique_user_product
  on public.reviews (user_id, product_id)
  where user_id is not null and product_id is not null;
