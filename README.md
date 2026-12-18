# TokenTrim (by Meterline)

**TokenTrim** is a free LLM API cost optimizer for engineering leads, founders, and AI product teams who need to understand and reduce rising model bills without sacrificing output quality. Visitors describe their workload in plain English or enter token volumes manually, then get a deterministic breakdown of optimization options, Indian Rupee (`₹`) estimates, and a privacy-safe shareable report.

- **Live Deployed URL:** `[Add your Vercel URL here after deploying, e.g. https://tokentrim.vercel.app]`
- **Demo Video:** `[Add Loom / YouTube unlisted link here]`
- **CI Status:** Automated `lint`, `typecheck`, `test`, and production build on pushes and pull requests targeting `main` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

---

## What It Does (At a Glance)

1. **Plain-English AI Intake (Optional & Fault-Tolerant):** Paste a sentence like *"Support bot on GPT-4-class models, 40k chats/mo, long system prompt, plus a nightly job tagging 200k tickets."* Gemini (`gemini-3.1-flash-lite`) extracts structured workload lines and marks every guessed value with an **`Inferred`** badge for human review before any calculation runs. If AI is off, times out, or hits the daily cap, the app falls back cleanly to the manual editor.
2. **Multi-Line Workload Builder:** Edit or add up to 12 workload lines across **18 models from 6 providers** (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Together AI open-weight Llama), with flagship, mid-tier, and small options per provider. Form state persists automatically in `localStorage`.
3. **Deterministic Non-Double-Counting Cost Engine:** Zero AI is used in the math. Every optimization lever runs sequentially on disjoint slices of the remaining spend:
   - **1. Model Downgrade:** Moves traffic to the cheapest model meeting the line's task type & quality bar (`must stay frontier`, `good enough is fine`, `cheapest that works`).
   - **2. Prompt Caching:** Applies the active model's real cache-hit rate strictly to the **real-time (`1 − batch%`)** traffic slice when prefix tokens meet the provider minimum.
   - **3. Batch / Off-Peak:** Applies the 50% async discount strictly to the **batchable (`batch%`)** slice so caching and batching never overlap.
   - **4. Complexity Routing:** Cascades easy queries (`20%` for frontier, `35%` for good-enough, `0%` for cheapest) to the provider's smallest capable model.
   - **5. Meterline Committed Capacity:** Applies a flat **20% discount** on top of already-optimised spend (prominently surfaced when savings exceed `$1,000/mo`; honestly flagged with price-drop alerts when savings are under `$50/mo`).
4. **Shareable Report URL & Dynamic OG Card:** Every report generates `/r/[id]` (stripping email and company name at the database level) plus a dynamically rendered `1200×630` Open Graph image at `/r/[id]/opengraph-image`.
5. **Indian Rupee (`₹`) Display & Abuse Protection:** Displays all user-facing costs, dropdown prices, charts, spend bands, and emails in Indian Rupees (`en-IN` lakh/crore formatting at `₹92 / $1 USD`) while keeping rate cards anchored to official USD docs. Production abuse limits use atomic Supabase rate counters and reserve `$0.005` per outbound Gemini attempt toward a shared **`$5.00/day`** cap; intake text is capped at `1,200` characters.

---

## Screenshots

*(Add 3+ screenshots of the deployed app before final submission)*

1. **Landing & Plain-English Intake:** `[Add screenshot-1-intake.png]`
2. **Results Headline & Lever Waterfall Chart:** `[Add screenshot-2-results.png]`
3. **Per-Line Top-3 Model Comparison & Shareable OG Preview:** `[Add screenshot-3-share.png]`

---

## Project Structure

```text
TokenTrim/
├── .github/workflows/ci.yml        # GitHub Actions: lint, typecheck, tests, and production build
├── supabase/schema.sql             # Postgres schema (public-safe reports + private leads with RLS)
├── src/
│   ├── app/
│   │   ├── page.tsx                # Landing page & calculator entry
│   │   ├── icon.tsx                # App favicon ("TT")
│   │   ├── api/
│   │   │   ├── intake/route.ts     # Gemini 3.1 Flash-Lite plain-English parser + rate/budget guard
│   │   │   ├── reports/route.ts    # Validates workload, runs deterministic engine, saves report
│   │   │   └── leads/route.ts      # Saves lead capture & triggers Resend transactional email
│   │   └── r/[id]/
│   │       ├── page.tsx            # Public shareable report page (SSR + OG/Twitter metadata)
│   │       └── opengraph-image.tsx # Dynamic 1200x630 PNG share card
│   ├── components/
│   │   ├── WorkloadBuilder.tsx     # Plain-English intake + multi-line editor + localStorage sync
│   │   ├── ResultsView.tsx         # Headline savings, Meterline/lean callouts, top-3 options, lead form
│   │   └── LeverChart.tsx          # Lightweight responsive lever-contribution bar chart
│   └── lib/
│       ├── models.ts               # 18-model catalog across 6 providers + task capability ranks
│       ├── cost-engine.ts          # Deterministic 5-step non-double-counting optimization engine
│       ├── currency.ts             # USD -> INR (₹92/$1) and en-IN lakh/crore formatting helpers
│       ├── schemas.ts              # Zod schemas for workloads, AI intake JSON, and lead capture
│       ├── intake.ts               # Intake system prompt & JSON normalization/snap fallback
│       ├── intake-constants.ts     # Browser-safe shared intake input length limit
│       ├── abuse-protection.ts     # IP sliding-window rate limiter & hard $5/day LLM budget cap
│       ├── storage.ts              # Supabase Postgres adapter with local JSON dev fallback
│       ├── email.ts                # Resend transactional email helper
│       ├── cost-engine.test.ts     # 8 unit tests (cost math, non-double-counting, INR formatting)
│       ├── intake.test.ts          # 5 unit tests (intake JSON validation, model snap, rate/budget caps)
│       └── storage.test.ts         # Production Supabase configuration guard
└── *.md                            # Engineering & Entrepreneurial documentation (indexed below)
```

---

## Quick Start

### 1. Install & Run Locally

```bash
git clone https://github.com/Abhijeet0848/TokenTrim.git
cd TokenTrim
npm install
cp .env.example .env.local
npm run dev
```

Open **`http://localhost:3000`**.
- **Without external keys:** TokenTrim runs out of the box in local dev mode using the manual workload editor, deterministic cost engine, and `.tokentrim-data/store.json` persistence.
- **With `GEMINI_API_KEY` in `.env.local`:** Plain-English AI intake ("Extract Fields") calls Gemini live.

### 2. Run Quality Checks & Tests

```bash
npm run lint       # ESLint checks
npm run typecheck  # TypeScript strict mode (tsc --noEmit)
npm run test       # 14 automated tests via node:test
npm run build      # Production Next.js build
```

### 3. Database Setup (Supabase)

1. Create a free project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** and execute [`supabase/schema.sql`](supabase/schema.sql). This creates `public.reports` and `public.leads` with Row Level Security enabled so only server routes using `SUPABASE_SERVICE_ROLE_KEY` can read/write.

### 4. Deploy to Vercel

1. Push this repository to GitHub and import it into [Vercel](https://vercel.com/new). Vercel should detect **Next.js** automatically; keep the project root as the repository root and use the default install/build commands.
2. Before deploying, run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor and configure the required environment variables below in **Project Settings → Environment Variables**. Configure Supabase and Resend for every Vercel environment where their features should work.
3. Set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin for **Production** (for example `https://tokentrim.example.com`, with no path). Vercel’s built-in `VERCEL_URL` is used for preview metadata when this variable is not set there.
4. Deploy, then verify the landing page, report creation, `/r/<id>`, `/r/<id>/opengraph-image`, AI intake, and lead email on the deployed environment.

**Production requirement:** Configure both Supabase variables and run `supabase/schema.sql` before deploying; the schema creates the report, lead, shared rate-limit, and daily intake-budget tables and RPCs. Configure Resend and a verified sender to enable lead capture emails. Local JSON persistence and in-memory abuse limits are for development only. Configure `GEMINI_API_KEY` to enable plain-English intake; without it, users can still use the manual workload editor. The budget guard supports only the two configured Gemini Flash-Lite model IDs.

### Environment Variables

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Yes (prod) | Canonical origin used in share links, OG metadata, and emails |
| `GEMINI_API_KEY` | Required for AI intake | Server-only Google Gemini API key for `/api/intake`; without it, manual workload entry remains available |
| `GEMINI_MODEL` | Optional | Only `gemini-3.1-flash-lite` and `gemini-flash-lite-latest` are allowed; defaults to the first |
| `INTAKE_DAILY_BUDGET_USD` | Optional | Hard daily spend cap on Gemini key (max `$5.00`) |
| `AI_INTAKE_ENABLED` | Optional | Set `"false"` to disable AI intake and force manual mode |
| `SUPABASE_URL` | Yes (prod) | Supabase project URL (server-only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (prod) | Supabase service role key used strictly inside Next.js API routes |
| `RESEND_API_KEY` | Yes (prod) | Resend API key for emailing report links |
| `RESEND_FROM_EMAIL` | Yes (prod) | Verified sender address (e.g. `TokenTrim <reports@yourdomain.com>`) |

---

## Decisions (5 Key Trade-Offs)

1. **Sequential disjoint slicing for Caching vs. Batch (`1 − batch%` vs. `batch%`):** Many teams assume you can multiply a 90% caching discount and a 50% batch discount across 100% of tokens. Several providers (like Together AI and Groq) explicitly disallow stacking batch and caching. Applying caching *only* to the real-time `(1 − batch%)` slice and batch *only* to the async `batch%` slice guarantees zero double-counting and produces numbers engineers can defend in a budget review.
2. **Gemini Flash-Lite solely for intake; 100% deterministic TypeScript for math:** Using an LLM to calculate costs or invent recommendations is slow, expensive, and non-reproducible. Constraining Gemini strictly to structured JSON extraction (`responseSchema` + Zod validation), reserving `$0.005` per outbound attempt, and applying one 15s deadline keeps spend bounded and preserves instant manual fallback.
3. **Splitting `reports` (public-safe) and `leads` (private) at the database table level:** Rather than filtering out `email` and `companyName` in frontend props, we never write PII into the `reports` table at all. Even if someone inspects the SSR payload or `/r/[id]` response, email and company name physically do not exist on the public report record.
4. **Native Node test runner (`node:test`) + pure HTML/CSS charts instead of Vitest/Recharts:** Keeping charting in lightweight semantic HTML/CSS bars avoids shipping 150KB+ of client chart JS, protecting mobile Lighthouse Performance (≥ 85). Compiling tests with `tsc` and running `node --test` avoids unsigned `.node` addon blocks on locked-down Windows machines while staying identical in Ubuntu GitHub Actions CI.
5. **Conservative provider & FX assumptions (Peak DeepSeek rates, `$0` serverless cache on Together, `₹92/$1` display):** DeepSeek offers 50% off-peak rates outside busy UTC windows, and Together serverless offers best-effort caching with no TTL SLA. We baseline DeepSeek at Peak rates (modeling Off-Peak only on the async/batchable share) and model `$0` serverless cache savings on Together, while converting display figures cleanly at `₹92 / $1 USD` so users see realistic budgets without unpleasant invoice surprises.

---

## Documentation Index

| Engineering Files | Entrepreneurial Files |
| :--- | :--- |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) — System diagram, data flow, cost bounds, 10k/day scaling | [`GTM.md`](GTM.md) — Target persona, launch channels, 30-day plan for 100 users |
| [`PRICING_SOURCES.md`](PRICING_SOURCES.md) — Verified Dec 2026 official rates for all 6 providers | [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md) — LTV, channel CAC, funnel math to $1M ARR |
| [`MODEL_TIERS.md`](MODEL_TIERS.md) — Quality tiers per task type with benchmark citations | [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) — Interview guide & 3 real conversation slots |
| [`PROMPTS.md`](PROMPTS.md) — Full Gemini intake prompt, schema, and iterations | [`LANDING_COPY.md`](LANDING_COPY.md) — Headline, subheadline, CTAs, social proof, FAQ |
| [`TESTS.md`](TESTS.md) — Inventory of all 14 automated tests & how to run them | [`METRICS.md`](METRICS.md) — North Star metric, 3 input metrics, instrumentation |
| [`BUILD_LOG.md`](BUILD_LOG.md) — Daily progress log across the 6-day build | [`RETRO.md`](RETRO.md) — 5 retrospective reflections & self-ratings |
