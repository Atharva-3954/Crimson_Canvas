-- Step 10A: Supabase Storage bucket for Crimson Canvas product artwork
-- Run this script once in the Supabase Dashboard -> SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;   

-- Public read-only access for uploaded product images.
-- No INSERT, UPDATE, or DELETE policies exist for anon or authenticated users;
-- uploads and removals run strictly through server-side admin actions using service_role.
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
on storage.objects
for select
to public
using (bucket_id = 'product-images');
