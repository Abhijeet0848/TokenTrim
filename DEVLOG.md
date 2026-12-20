# Development Log (`DEVLOG.md`)

Chronological engineering log for **TokenTrim by Meterline**, sourced directly from repository git history and live deployment verification. For the day-by-day 6-day assignment summary (including off-days), see [`BUILD_LOG.md`](BUILD_LOG.md).

## Current Status

- **Live deployment:** `https://token-trim-eight.vercel.app`
- **Repository:** `https://github.com/Abhijeet0848/TokenTrim` (`main`, public)
- **CI status:** Green on latest commit (`264bc6c`) — runs `npm run lint`, `npx tsc --noEmit`, `npm run test`, and `npm run build` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml)
- **Automated tests:** 36 passing tests (25 Node unit tests + 11 Vitest tests); see [`TESTS.md`](TESTS.md)
- **Distinct commit days:** 3 (`2026-12-15`, `2026-12-18`, `2026-12-20`)

## Timeline by Commit Date

### 2026-12-15 — Initial Architecture, Engine, AI Intake, UI & Docs
- `1f06a94` — Scaffolded Next.js 15 TypeScript app, Supabase schema (`supabase/schema.sql`), and GitHub Actions CI.
- `d4eaa95` — Added 18-model catalog across 6 providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `openrouter`) and deterministic, sequential, non-double-counting cost engine.
- `3834e3a` — Added Gemini plain-English intake route with Zod schema validation, `$5/day` spend guard, rate limiting, and Supabase/Resend routes.
- `2f816ae` — Built workload builder UI (`localStorage` persistence), results dashboard, CSS/HTML lever breakdown chart, and dynamic Open Graph image.
- `8136286` — Added initial architecture, pricing sources, model tiers, prompts, and GTM documentation.
- `c77aed7`, `95ecaa4`, `51958a7`, `0f54a28` — Simplified UI to focus on assignment features and improved mobile layout (44px touch targets, iOS input zoom fix, form column widths, textarea height).
- `b7238ca` — Switched default Gemini intake model to `gemini-3.1-flash-lite` with fallback and added app icon.
- `857dcf9` — Added INR display currency conversion (later reversed to USD on `2026-12-20`).

### 2026-12-18 — Production Deployment Prep
- `d57d7cd` — Prepared TokenTrim configuration for Vercel production deployment.
- `6c10d1f` — Intermediate checkpoint commit.

### 2026-12-20 — Production DB Fixes, USD Reversal, & Documentation Audit
- `bec7ff8`, `5072215`, `8a41cf9` — Completed optimizer updates, reporting improvements, and merged PR #1.
- `bd37e17` — Fixed Postgres `42501` (`permission denied for table reports`) by adding explicit `service_role` schema and table `GRANT`s in `supabase/schema.sql`, and clarified safe DB error hints in `src/app/api/reports/route.ts`.
- `4c2ff23` — Fixed Postgres `42702` (`column reference "reserved_usd" is ambiguous`) inside `public.reserve_intake_budget` by qualifying `public.intake_daily_budget` columns with alias `b`. Applied SQL in Supabase SQL Editor and verified all 4 live checks (`reports`, `leads`, `consume_rate_limit`, `reserve_intake_budget`) returned `OK`.
- `da2853a` — Reversed display currency from INR back to USD (`$`) across `src/lib/currency.ts`, UI components, share metadata, dynamic OG image, email template, and tests so display figures match official USD provider rate cards and `$1,000`/`$50` tier thresholds.
- `af085d3` — Renamed 3 root docs from spaces to underscores (`CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `UNIT_ECONOMICS.md`), populated `MODEL_TIERS.md` directly from `src/data/models.ts`, added Vercel/Supabase deploy instructions to `README.md`, and updated `ARCHITECTURE.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, and `BUILD_LOG.md`.
- `d58a8a2` — Completed `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `RETRO.md`, and `BUILD_LOG.md` within required word-count ranges.
- `dcd6805` — Removed placeholder submission links from `README.md`.
- `264bc6c` — Added `alternates.canonical` and `openGraph.url` metadata to `src/app/layout.tsx`.

## Known Open Items & Honest Caveats

- **Customer discovery:** [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) still requires 3 real user interviews (no fictional interviews were added).
- **Build log hours:** Active-day hour counts and off-day reasons in [`BUILD_LOG.md`](BUILD_LOG.md) should be verified by the author.
- **Git commit cadence:** Commits span 3 distinct calendar days (`2026-12-15`, `2026-12-18`, `2026-12-20`) rather than 5+.
- **Email delivery:** Production lead capture / report emailing requires `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in Vercel Environment Variables.
- **Mobile Lighthouse scores:** Not yet formally measured on the deployed URL.
