# Crimson Canvas

A painting gallery and shop built as a portfolio project (demo only — no real sales). All gallery paintings, portraits, and studio visuals shown on the site are AI-generated artwork.

## Tech Stack

- Next.js (App Router, `src/` directory)
- TypeScript (`strict: true`)
- Tailwind CSS
- ESLint
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- Embla Carousel & Lucide Icons
- npm

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy environment template when variables are added in later steps:

```bash
cp .env.example .env.local
```

3. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the development server
- `npm run lint` — Run ESLint checks
- `npm run build` — Create an optimized production build
- `npm run start` — Serve the production build locally

## Project Status

- **Step 1 (Current):** Project setup, theme tokens (`#e8392f`, `#1c1c1c`, `#f7f7f7`, `#ffffff`), `Oswald` & `Inter` fonts, `Button` & `SectionHeading` UI primitives, and a temporary style guide on `/`.
