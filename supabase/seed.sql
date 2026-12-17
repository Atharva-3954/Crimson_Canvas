-- Crimson Canvas Sample Seed Data (Portfolio Demo Only)
-- Prices are stored in integer INR paise (e.g., 1250000 = INR 12,500.00).

insert into public.products (
  slug,
  title,
  description,
  category,
  price_paise,
  medium,
  dimensions,
  stock,
  image_path,
  is_active
)
values
  (
    'crimson-horizon',
    'Crimson Horizon',
    'A glowing red sun suspended over dark impasto waves with gold and teal reflections.',
    'Seascape',
    1250000,
    'Acrylic on linen',
    '24 x 30 in',
    1,
    '/images/art-7.png',
    true
  ),
  (
    'ember-nocturne',
    'Ember Swirl',
    'A sweeping fiery swirl of crimson, teal, and metallic gold across textured dark canvas.',
    'Abstract',
    1680000,
    'Mixed media on canvas',
    '30 x 40 in',
    1,
    '/images/art-2.png',
    true
  ),
  (
    'quiet-vermilion',
    'Crimson Blossom',
    'Expressive blossom tree bursting with layered crimson petals on richly textured canvas.',
    'Nature',
    920000,
    'Oil & acrylic impasto',
    '18 x 24 in',
    2,
    '/images/art-1.png',
    true
  ),
  (
    'studio-study-iv',
    'Crimson & Gold Blocks',
    'Architectural palette-knife colour blocks in crimson, deep ink, turquoise, and gold.',
    'Abstract',
    1450000,
    'Acrylic on raw canvas',
    '24 x 36 in',
    1,
    '/images/art-6.png',
    true
  ),
  (
    'paper-and-ink',
    'Rainy Boulevard',
    'Atmospheric rainy street scene illuminated by warm storefront reflections and crimson tones.',
    'Cityscape',
    1050000,
    'Oil on canvas',
    '20 x 26 in',
    2,
    '/images/art-4.png',
    true
  ),
  (
    'vermilion-fold',
    'Scarlet Dancer',
    'Graceful dancer wrapped in flowing scarlet fabric and gold brushwork mid-turn.',
    'Figurative',
    1180000,
    'Acrylic on linen',
    '24 x 30 in',
    1,
    '/images/art-11.png',
    true
  ),
  (
    'charcoal-echo',
    'Shadow Panther',
    'Sleek black panther emerging from sweeping crimson brushstrokes with luminous eyes.',
    'Wildlife',
    1540000,
    'Mixed media on linen',
    '28 x 36 in',
    1,
    '/images/art-8.png',
    true
  ),
  (
    'quiet-geometry',
    'Alpine Sunset',
    'Dramatic mountain peaks lit by a crimson and gold sunset reflecting over still water.',
    'Landscape',
    1320000,
    'Acrylic on cotton canvas',
    '24 x 32 in',
    3,
    '/images/art-12.png',
    true
  )
on conflict (slug) do nothing;

insert into public.coupons (
  code,
  discount_type,
  discount_value,
  min_order_paise,
  max_uses,
  is_active
)
values
  (
    'CRIMSON10',
    'percent',
    10,
    500000,
    100,
    true
  )
on conflict (code) do nothing;
