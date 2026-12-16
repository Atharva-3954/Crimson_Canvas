# Project Rules — Crimson Canvas

## Purpose
**Crimson Canvas** is a painting gallery and shop built as a fresher's portfolio project (no real sales). Work is implemented in small, incremental steps.

## Tech Stack
- **Framework:** Next.js (latest stable, App Router, `src/` directory)
- **Language:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS
- **Linting:** ESLint (`eslint-config-next`)
- **Package Manager:** npm
- **Planned Additions (future steps only):** Supabase, Zustand, React Hook Form, Zod, Embla, Lucide, Razorpay (test mode), Resend

## Engineering & Design Rules
1. **Mobile-first:** Build layouts for small viewports first, then enhance for larger breakpoints (`sm:`, `md:`, `lg:`).
2. **Small reusable components:** Keep components focused, single-purpose, and composable under `src/components/`.
3. **No `any` types:** Keep TypeScript strict everywhere; define explicit types and interfaces in components or `src/types/`.
4. **No secrets in code:** Never hardcode API keys, tokens, or credentials. Store environment secrets in `.env.local` and document variable names (without values) in `.env.example`.
5. **Original code and design:** Write original implementation code and custom UI tailored to Crimson Canvas.
6. **Explain changes after each step:** Summarize what changed and how the directory/component structure works in plain English at the end of every step.

