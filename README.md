# TokenTrim (by Meterline)

**TokenTrim** is a free LLM API cost optimizer built for engineering leads, founders, and AI product teams who want to know why their monthly AI bill keeps growing—and exactly how much they can cut without sacrificing output quality. Visitors describe their workload in plain English (or enter token volumes manually) and get an instant, deterministic breakdown across model downgrades, prompt caching, batch pricing, complexity routing, and Meterline committed capacity, complete with a privacy-safe shareable URL and dynamic Open Graph card.

**Live Deployed URL:** `[Add your Vercel URL here after deploying, e.g. https://tokentrim.vercel.app]`

**Demo Video:** `[Add Loom / YouTube unlisted link here]`

## Screenshots
*(Add 3+ screenshots of the deployed app before final submission)*
1. Landing & Plain-English Intake (`[screenshot-1-intake.png]`)
2. Results Headline & Lever Waterfall Chart (`[screenshot-2-results.png]`)
3. Per-Line Top-3 Model Comparison & Shareable OG Preview (`[screenshot-3-share.png]`)

---

## Quick Start

### 1. Install & Run Locally
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`. Without external API keys configured, TokenTrim automatically runs in local-dev mode (manual workload builder + deterministic cost engine + `.tokentrim-data/store.json` persistence).

### 2. Run Quality Checks & Tests
```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### 3. Database Setup (Supabase)
Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL Editor to create the `reports` and `leads` tables with Row Level Security enabled.

### 4. Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repo in Vercel (Framework Preset: **Next.js**).
3. Configure the environment variables below in Vercel Project Settings, then deploy.

### Environment Variables

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Yes (prod) | Canonical public origin for share URLs, OG metadata, and report emails |
| `GEMINI_API_KEY` | Optional (for AI intake) | Server-only Google Gemini API key for `/api/intake` |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.1-flash-lite` |
| `INTAKE_DAILY_BUDGET_USD` | Optional | Daily hard spend cap on Gemini key (max `$5.00`) |
| `AI_INTAKE_ENABLED` | Optional | Set `"false"` to disable AI intake and test manual-only fallback |
| `SUPABASE_URL` | Yes (prod) | Supabase project URL (server-only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (prod) | Supabase service role key used only in Next.js API routes |
| `RESEND_API_KEY` | Optional (for email) | Resend API key for transactional report links |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (e.g. `TokenTrim <reports@yourdomain.com>`) |

---

## Decisions (5 Key Trade-Offs)

1. **Sequential disjoint slicing for Caching vs. Batch (`1 - batch%` vs. `batch%`):** Many teams assume you can multiply a 90% caching discount and a 50% batch discount across 100% of tokens. Several providers (like Together AI and Groq) explicitly disallow stacking batch and caching. Applying caching *only* to the real-time `(1 - batch%)` slice and batch *only* to the async `batch%` slice guarantees zero double-counting and produces numbers engineers can defend in a budget review.
2. **Gemini 3.1 Flash-Lite solely for intake; 100% deterministic TypeScript for math:** Using an LLM to calculate costs or invent recommendations is slow, expensive, and non-reproducible. Constraining Gemini strictly to structured JSON extraction (`responseSchema` + Zod validation) with a 15s timeout and instant manual fallback keeps unit economics tiny (<$0.002/parse) and ensures identical inputs always produce identical dollar figures.
3. **Splitting `reports` (public-safe) and `leads` (private) at the database table level:** Rather than filtering out `email` and `companyName` in frontend props, we never write PII into the `reports` table at all. Even if someone inspects the SSR payload or `/r/[id]` API response, email and company name physically do not exist on the public report record.
4. **Native Node test runner (`node:test`) + pure CSS/SVG charts instead of Vitest/Recharts:** Keeping charting in lightweight semantic HTML/CSS bars avoids shipping 150KB+ of client chart JS, protecting mobile Lighthouse Performance (>=85). Compiling tests with `tsc` and running `node --test` avoids unsigned `.node` addon blocks on locked-down Windows machines while staying identical in Ubuntu GitHub Actions CI.
5. **Conservative provider assumptions (Peak DeepSeek rates, $0 serverless cache on Together):** DeepSeek offers 50% off-peak rates outside busy UTC windows, and Together serverless offers best-effort caching with no TTL SLA. We baseline DeepSeek at Peak rates (modeling Off-Peak only on the async/batchable share) and model `$0` serverless cache savings on Together so users are pleasantly surprised by actual invoices rather than disappointed.
