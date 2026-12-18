# Build Log

## Day 1 — 2026-12-15
**Hours worked:** 5
**Shipped today:**
- Researched and documented December 2026 official pricing and benchmark placements across all 6 providers (18 models total: flagship, mid-tier, and small for OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Together AI) in `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
- Scaffolded Next.js 15 + TypeScript + Tailwind CSS project with GitHub Actions CI (`.github/workflows/ci.yml`), `.env.example`, and Supabase SQL schema (`supabase/schema.sql`).
- Built deterministic non-double-counting cost engine (`src/lib/cost-engine.ts`), Zod schemas (`src/lib/schemas.ts`), Gemini 2.5 Flash plain-English intake (`src/app/api/intake/route.ts`), IP rate limiter & $5/day LLM budget guard (`src/lib/abuse-protection.ts`), Supabase/local persistence (`src/lib/storage.ts`), and Resend email integration (`src/lib/email.ts`).
- Built interactive `WorkloadBuilder` (with `localStorage` persistence and `Inferred` badges), `ResultsView` (headline metrics, honest `<$50/mo` & `>$1k/mo` Meterline callouts, pure CSS/SVG `LeverChart`, top-3 model options, lead capture), shareable `/r/[id]` route, and dynamic OG PNG card (`opengraph-image.tsx`).
- Drafted initial `ARCHITECTURE.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, `TESTS.md`, and `README.md`.
**Learned:**
- Disjoint traffic slicing (`1 - batch%` for real-time caching, `batch%` for async batch discounts) makes it mathematically impossible to double-count prompt caching and batch discounts across providers like Together/Groq that don't stack them.
- Windows Application Control blocks unsigned native `.node` binaries (like Rollup inside Vitest), so switching tests to Node's built-in `node:test` compiled with `tsc` makes the suite run reliably both locally on Windows and in Ubuntu CI.
- Removing `next/font/google` in favor of system font stacks eliminates build-time Google Fonts network fetches and keeps mobile Lighthouse fast.
**Stuck on:**
- Need to connect live Supabase, Resend, and Gemini API keys in `.env.local` / Vercel, deploy publicly, and run 3 real customer interviews before finalizing `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:**
- Wire live Supabase + Resend + Gemini keys, deploy preview to Vercel, test plain-English intake against tricky real inputs, and schedule first 1–2 customer conversations.

## Day 2 - YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** Pending — deploy preview and test live API integrations.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Pending.

## Day 3 - YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** Pending — conduct customer interviews and iterate on defaults/UX from real feedback.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Pending.

## Day 4 — 2026-12-18
**Hours worked:** 0.5
**Shipped today:**
- Compared the repository against the assignment PDF and replaced process-local production rate limits and intake-budget checks with atomic Supabase RPCs.
- Reserved a bounded amount for each outbound Gemini attempt, restricted the configured model to the two documented Flash-Lite IDs, and made both model attempts share one 15-second deadline.
- Added a clearly labeled mocked social-proof block, changed the high-savings CTA to request rather than claim a booked call, and aligned the architecture, test inventory, and submission docs.
- Added regression coverage for production Supabase requirements and the per-attempt budget reservation.
**Learned:**
- Serverless in-memory counters do not enforce a global per-IP or daily budget limit; production abuse controls need shared atomic storage.
- Importing server-only storage through a constant used by the browser breaks the Next.js production build, so shared form limits belong in a browser-safe module.
**Stuck on:**
- Production deployment still needs Supabase setup, configured deployment services, real customer interviews, and live evidence.
**Tomorrow:**
- Configure and verify the hosted database and deployment, then complete only the interview and evidence tasks that can be done for real.

## Day 5 - YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** Pending — refine `GTM.md`, `UNIT_ECONOMICS.md`, and complete `CUSTOMER_CONVERSATIONS.md`.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Pending.

## Day 6 - YYYY-MM-DD
**Hours worked:** 0
**Shipped today:** Pending — capture screenshots, record demo video, finalize `RETRO.md`, push final green CI commit, and submit.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Submission complete.
