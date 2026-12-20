# Build Log

> Note: Commit summaries below are sourced directly from `git log`. Verify and adjust `Hours worked` and day-off reasons so every entry matches your real schedule.

## Day 1 — 2026-12-15
**Hours worked:** [VERIFY ACTUAL HOURS]
**Shipped today:**
- Scaffolded Next.js 15 TypeScript app, Supabase schema, and GitHub Actions CI (`1f06a94`).
- Built 18-model catalog across 6 providers and deterministic sequential cost engine (`d4eaa95`).
- Added Gemini plain-English intake with Zod schema validation, `$5/day` cap, and Supabase/Resend routes (`3834e3a`).
- Built workload builder UI, results dashboard, lever chart, and dynamic OG preview image (`2f816ae`).
- Added engineering and GTM documentation drafts (`8136286`).
- Improved mobile layout, 44px touch targets, iOS input zoom handling, form column widths, and textarea height (`c77aed7`, `95ecaa4`, `51958a7`, `0f54a28`).
- Switched default intake model to `gemini-3.1-flash-lite` with fallback and app icon (`b7238ca`), and added INR display conversion (`857dcf9`).
**Learned:** Local JSON fallback lets development move fast without blocking on hosted DB keys, and `inferredFields` keeps AI estimates honest before math runs.
**Stuck on:** Tuning responsive form widths and mobile textarea height so dropdown labels did not truncate.
**Tomorrow:** Prepare production deployment configuration and test hosted environment variables.

## Day 2 — 2026-12-16
**Hours worked:** 0
**Shipped today:** No commits — day off [ADD ONE-LINE REASON, e.g., coursework/exams/other commitments].
**Learned:** N/A
**Stuck on:** None.
**Tomorrow:** Continue deployment prep.

## Day 3 — 2026-12-17
**Hours worked:** 0
**Shipped today:** No commits — day off [ADD ONE-LINE REASON, e.g., coursework/exams/other commitments].
**Learned:** N/A
**Stuck on:** None.
**Tomorrow:** Prepare TokenTrim for Vercel production deployment.

## Day 4 — 2026-12-18
**Hours worked:** [VERIFY ACTUAL HOURS]
**Shipped today:**
- Prepared TokenTrim for production deployment (`d57d7cd`) and pushed checkpoint (`6c10d1f`).
**Learned:** Production requires Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) and Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) with no silent local JSON fallback.
**Stuck on:** Ensuring all hosted env vars and database permissions line up cleanly on Vercel.
**Tomorrow:** Finish reporting updates and verify live production flows.

## Day 5 — 2026-12-19
**Hours worked:** 0
**Shipped today:** No commits — day off [ADD ONE-LINE REASON, e.g., coursework/exams/other commitments].
**Learned:** N/A
**Stuck on:** None.
**Tomorrow:** Verify live deployment, audit against every PDF requirement, and fix blockers.

## Day 6 — 2026-12-20
**Hours worked:** [VERIFY ACTUAL HOURS]
**Shipped today:**
- Completed Meterline optimizer updates, reporting improvements, and merged PR #1 (`bec7ff8`, `5072215`, `8a41cf9`).
- Diagnosed live Supabase errors (`42501` missing `service_role` table grants and `42702` ambiguous `reserved_usd` in `reserve_intake_budget`), fixed `supabase/schema.sql` and `src/app/api/reports/route.ts` (`bd37e17`, `4c2ff23`), applied SQL live, and verified all 4 Supabase checks returned `OK`.
- Reversed display currency from INR back to USD across UI, OG image, email, and tests (`da2853a`).
- Renamed 3 root docs to exact underscore names (`CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `UNIT_ECONOMICS.md`), populated `MODEL_TIERS.md`, updated `README.md`, `ARCHITECTURE.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `RETRO.md`, and `BUILD_LOG.md`.
**Learned:** Never rely on local JSON fallback to verify production database setup — always probe the actual hosted RPCs and check exact filenames against the submission spec.
**Stuck on:** Need to push local commits via authenticated terminal, add real screenshots/demo video/Lighthouse scores, and complete real customer conversations.
**Tomorrow:** Finalize real submission assets, push to `main`, confirm green CI and Vercel deploy, and submit.
