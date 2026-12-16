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
    'A bold ivory and crimson diagonal study balanced with matte charcoal geometry on primed linen.',
    'Abstract',
    1250000,
    'Acrylic on linen',
    '24 x 30 in',
    1,
    '/images/art-1.png',
    true
  ),
  (
    'ember-nocturne',
    'Ember Nocturne',
    'Deep charcoal layers lifted by warm bone blocks and vibrant crimson brushwork for evening spaces.',
    'Modernist',
    1680000,
    'Mixed media on canvas',
    '30 x 40 in',
    1,
    '/images/art-2.png',
    true
  ),
  (
    'quiet-vermilion',
    'Quiet Vermilion',
    'Restrained warm-stone minimalist study pairing a muted red pillar with a slate focal orb.',
    'Minimalist',
    920000,
    'Oil & acrylic study',
    '18 x 24 in',
    2,
    '/images/art-3.png',
    true
  ),
  (
    'studio-study-iv',
    'Studio Study IV',
    'Rich oxblood and espresso tones anchored by an architectural off-white geometric plane.',
    'Abstract',
    1450000,
    'Acrylic on raw canvas',
    '24 x 36 in',
    1,
    '/images/art-4.png',
    true
  ),
  (
    'paper-and-ink',
    'Paper & Ink',
    'Cool paper-grey minimalist canvas defined by a stark ink silhouette and crisp crimson stripe.',
    'Minimalist',
    1050000,
    'Acrylic & charcoal',
    '20 x 26 in',
    2,
    '/images/art-5.png',
    true
  ),
  (
    'vermilion-fold',
    'Vermilion Fold',
    'Layered warm parchment study crossed by confident palette-knife strokes in studio red.',
    'Expressionist',
    1180000,
    'Acrylic on linen',
    '24 x 30 in',
    1,
    '/images/sold-1.png',
    true
  ),
  (
    'charcoal-echo',
    'Charcoal Echo',
    'Tactile slate-grey surface warmed with crisp vermilion accents and clean negative space.',
    'Modernist',
    1540000,
    'Mixed media on linen',
    '28 x 36 in',
    1,
    '/images/project-3.png',
    true
  ),
  (
    'quiet-geometry',
    'Quiet Geometry',
    'Soft stone-beige composition anchored by sharp ink forms and a signature red wedge.',
    'Minimalist',
    1320000,
    'Acrylic on cotton canvas',
    '24 x 32 in',
    3,
    '/images/project-4.png',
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

