# TokenTrim by Meterline

## Summary

TokenTrim is a free, no-login tool for estimating and optimizing LLM API spend from plain-English descriptions or manually entered workloads. It calculates recommendations deterministically and presents savings estimates that must be checked against current provider pricing before financial decisions.

## Submission links and evidence

- **Deployed URL:** `https://token-trim-eight.vercel.app`
- **Demo video:** `[ADD A DEMO VIDEO URL]`
- **Screenshot — workload intake:** `[ADD SCREENSHOT PATH OR URL]`
- **Screenshot — results and lever breakdown:** `[ADD SCREENSHOT PATH OR URL]`
- **Screenshot — public share report:** `[ADD SCREENSHOT PATH OR URL]`
- **Measured Lighthouse results:** `[ADD REAL PERFORMANCE / ACCESSIBILITY / BEST-PRACTICES SCORES OR MARK NOT MEASURED]`

Do not submit placeholder links or unverified Lighthouse scores as real evidence.

## Quick start

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Manual workload entry and deterministic calculations work without an LLM key. Local development uses a JSON store when Supabase is not configured. Configure the services below to enable AI intake, hosted persistence, and report email.

Useful checks:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Deploy (Vercel + Supabase)

1. Push the repository to GitHub and import it in **Vercel**.
2. Set **Settings → General → Root Directory** to `TokenTrim` if your Git repository root is the parent folder.
3. Run [`supabase/schema.sql`](supabase/schema.sql) in **Supabase Dashboard → SQL Editor** to create tables, `service_role` grants, and atomic rate-limit / daily-budget RPCs.
4. Configure the environment variables below under **Vercel → Project → Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your live HTTPS URL, e.g. `https://token-trim-eight.vercel.app`).
5. Trigger a production deploy and verify `POST /api/intake`, `POST /api/reports`, and `/r/[id]`.

## Environment variables

Copy `.env.example` to `.env.local`; never commit real secrets.

| Variable | Required for | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical share links | Public HTTPS origin; local default is `http://localhost:3000`. |
| `GEMINI_API_KEY` | AI intake | Server-side key. Without it, use the manual form. Production also requires the Supabase rate-limit and budget RPC setup. |
| `GEMINI_MODEL` | Optional AI configuration | Budget-guarded Gemini model selection. |
| `AI_INTAKE_ENABLED` | Optional AI configuration | Set to `false` to disable AI intake. |
| `INTAKE_DAILY_BUDGET_USD` | Optional AI configuration | Daily guard value; the implementation caps it at `$5`. |
| `SUPABASE_URL` | Hosted persistence / production limits | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Hosted persistence / production limits | Server-only service-role secret. |
| `RESEND_API_KEY` | Transactional email | Server-side Resend key. |
| `RESEND_FROM_EMAIL` | Transactional email | Verified sender address. |

## Screenshots and demo

1. **Landing and intake:** `[ADD REAL SCREENSHOT]`
2. **Calculated results:** `[ADD REAL SCREENSHOT]`
3. **Shareable report / Open Graph preview:** `[ADD REAL SCREENSHOT]`
4. **Demo recording:** `[ADD REAL VIDEO URL]`

## Decisions

1. **Deterministic math instead of LLM-generated estimates:** AI may extract workload fields, but a typed TypeScript engine performs all cost calculations so repeated inputs produce repeatable results.
2. **Human review of inferred fields:** Plain-English intake marks inferred values and lets the user edit them before calculation; this adds a review step in exchange for visibility into assumptions.
3. **Sequential levers instead of additive percentages:** Downgrade, caching, batch, routing, and the assumed committed-capacity discount apply in order to the remaining spend. This avoids counting the same dollar twice, though actual provider stacking rules still need verification.
4. **Separate public reports from private leads:** Workload and computed results are stored in the public-safe report record; email and optional company details are stored separately and are not passed to the public report page.
5. **Lightweight CSS/HTML charting instead of a chart dependency:** The current lever visualization avoids a large chart bundle; confirm the resulting mobile experience with real device and Lighthouse measurements.

## Pricing and estimate caveat

Provider list prices and documented cache/batch rates are linked to official sources and checked on 2026-12-20; review `PRICING_SOURCES.md` before relying on estimates because rates change. Cache storage, the assumed routing split, and Meterline's 20% committed-capacity discount are modeled assumptions; see `ARCHITECTURE.md`. DeepSeek R1 is retired and excluded from new recommendations.

## Documentation

- [Architecture and scale plan](ARCHITECTURE.md)
- [Build log](BUILD_LOG.md)
- [Retrospective](RETRO.md)
- [Test inventory](TESTS.md)
- [Pricing sources](PRICING_SOURCES.md)
- [Model tiers](MODEL_TIERS.md)
- [Prompt and schema](PROMPTS.md)
- [Go-to-market](GTM.md)
- [Unit economics](UNIT_ECONOMICS.md)
- [Customer conversations](CUSTOMER_CONVERSATIONS.md)
- [Landing copy](LANDING_COPY.md)
- [Metrics plan](METRICS.md)
