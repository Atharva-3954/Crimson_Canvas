-- Update existing seeded products with AI-generated artwork paths, titles, descriptions, and categories.
-- Slugs remain unchanged so existing links continue to work.

begin;

update public.products
set
  title = 'Crimson Horizon',
  description = 'A glowing red sun suspended over dark impasto waves with gold and teal reflections.',
  category = 'Seascape',
  image_path = '/images/art-7.png'
where slug = 'crimson-horizon';

update public.products
set
  title = 'Ember Swirl',
  description = 'A sweeping fiery swirl of crimson, teal, and metallic gold across textured dark canvas.',
  category = 'Abstract',
  image_path = '/images/art-2.png'
where slug = 'ember-nocturne';

update public.products
set
  title = 'Crimson Blossom',
  description = 'Expressive blossom tree bursting with layered crimson petals on richly textured canvas.',
  category = 'Nature',
  image_path = '/images/art-1.png'
where slug = 'quiet-vermilion';

update public.products
set
  title = 'Crimson & Gold Blocks',
  description = 'Architectural palette-knife colour blocks in crimson, deep ink, turquoise, and gold.',
  category = 'Abstract',
  image_path = '/images/art-6.png'
where slug = 'studio-study-iv';

update public.products
set
  title = 'Rainy Boulevard',
  description = 'Atmospheric rainy street scene illuminated by warm storefront reflections and crimson tones.',
  category = 'Cityscape',
  image_path = '/images/art-4.png'
where slug = 'paper-and-ink';

update public.productscla
set
  title = 'Scarlet Dancer',
  description = 'Graceful dancer wrapped in flowing scarlet fabric and gold brushwork mid-turn.',
  category = 'Figurative',
  image_path = '/images/art-11.png'
where slug = 'vermilion-fold';

update public.products
set
  title = 'Shadow Panther',
  description = 'Sleek black panther emerging from sweeping crimson brushstrokes with luminous eyes.',
  category = 'Wildlife',
  image_path = '/images/art-8.png'
where slug = 'charcoal-echo';

update public.products
set
  title = 'Alpine Sunset',
  description = 'Dramatic mountain peaks lit by a crimson and gold sunset reflecting over still water.',
  category = 'Landscape',
  image_path = '/images/art-12.png'
where slug = 'quiet-geometry';

commit;
