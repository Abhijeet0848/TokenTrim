# Retrospective

## 1. What was the hardest bug you hit, and how did you find it?

The hardest bug was a pair of silent production failures after deploying to Vercel with Supabase: `/api/intake` returned HTTP `503` (*"AI intake could not check the shared usage limit"*) and `/api/reports` returned HTTP `500` (*"Could not save the report"*), even though both endpoints returned `200` locally.

I initially suspected the `SUPABASE_URL` format (which included `/rest/v1/`) or wrong Vercel environment variables. Checking `src/lib/storage.ts` ruled out the URL suffix because the helper already strips `/rest/v1/`. Next, checking the local dev server logs revealed the first real clue: `[TokenTrim] Supabase unavailable (permission denied for table reports); using local report storage.` Locally, the JSON fallback hid the database error completely.

To isolate `/api/intake`, I ran a small Node script against the live Supabase URL using `@supabase/supabase-js` to test `reports`, `consume_rate_limit`, and `reserve_intake_budget` directly. That exposed **two separate Postgres errors**:
1. `42501`: `permission denied for table reports` — `supabase/schema.sql` granted `EXECUTE` on RPC functions to `service_role` but never granted `USAGE` on `public` or `SELECT, INSERT, UPDATE, DELETE` on the four tables.
2. `42702`: `column reference "reserved_usd" is ambiguous` inside `reserve_intake_budget` — the `returns table (allowed boolean, reserved_usd double precision)` output variable collided with the `intake_daily_budget.reserved_usd` column.

I fixed both in `supabase/schema.sql` (commits `bd37e17` and `4c2ff23`), improved safe error hints in `src/app/api/reports/route.ts`, ran the updated SQL in Supabase SQL Editor, and re-ran the Node probe until all four checks returned `OK`.

## 2. What decision you reversed during the week, and what changed your mind?

Midway through the build (commit `857dcf9`), I converted all displayed prices, savings cards, model dropdown labels, OG preview cards (`Rs.`), and monthly spend bands from **US Dollars (`$`)** into **Indian Rupees (`₹`)** using a hardcoded `USD_TO_INR = 92` exchange rate. The original idea was to localize the demo for an Indian audience reading the assignment.

Later I reversed that decision completely (commit `da2853a`) and switched the entire UI, metadata, OG image, email template, and spend bands back to **USD (`$`)**. Three things changed my mind:
1. Every official provider pricing page (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `OpenRouter`) bills in USD, so a hardcoded FX rate adds a silent, stale inaccuracy to an audit tool whose core promise is verifiable math.
2. The assignment's own tier thresholds (`>$1,000/month` high-savings callout and `<$50/month` already-efficient message) and unit economics targets (`$1M ARR`) are anchored in USD — converting display strings to INR while keeping threshold logic in USD created confusing mismatches.
3. The dynamic Open Graph image had to fall back to `"Rs."` because of font glyph issues with `₹`.

Going back to USD removed `USD_TO_INR` drift, matched the exact provider invoices engineers read, and kept legacy INR enum values in `src/lib/schemas.ts` only for backward compatibility.

## 3. How did your intake prompt evolve?

The intake prompt started as a loose extraction goal and evolved into the strict contract in `src/lib/intake.ts` and `src/lib/intakeSchema.ts` (documented in `PROMPTS.md`).

The main failure modes I designed against — covered by automated tests in `src/lib/intake.test.ts` and `tests/intake.test.ts` — were:
- **Hallucinated or retired model IDs:** Users write informal names like *"GPT-4-class models"*, and LLMs can emit retired aliases (like `deepseek-reasoner`) or slight naming typos. I constrained the prompt to the exact 17 active model IDs and added a server-side normalizer that snaps unknown IDs to the provider default while explicitly flagging `modelId` in `inferredFields`.
- **Silent assumptions looking like user facts:** Without explicit tracking, inferred token counts (e.g., assuming `600` input / `40` output for tagging) look authoritative. Adding the mandatory `inferredFields` array forced the UI to badge every estimated field for review before calculating costs.
- **Malformed JSON, timeouts, and model availability:** In commit `b7238ca`, I switched the default model to `gemini-3.1-flash-lite` with a `gemini-flash-lite-latest` fallback inside a shared 10-second `AbortController` deadline, backed by strict Zod bounds and a manual-form fallback.

One honest limitation remains: I did not run a large benchmark suite of messy real-world user descriptions against Gemini, so edge cases like mixed multi-language prompts or ambiguous spend descriptions still depend on the editable review step.

## 4. How did you use AI coding tools?

I used AI coding assistants for scaffolding Next.js routes and Tailwind components, generating initial test cases, drafting structural documentation outlines, and helping diagnose the live Supabase errors (`42501` and `42702`).

I intentionally **did not** trust AI coding tools blindly on three things:
1. **Deterministic math and pricing:** All cost calculations live in typed, unit-tested TypeScript (`src/lib/costEngine.ts`) — never inside an LLM call — and every active rate card in `src/data/models.ts` links back to an official pricing page checked on `2026-12-20`.
2. **Production config and security:** Environment secrets stay server-only in `.env.local` (gitignored), Supabase RLS locks down all four tables from `anon`/`authenticated`, and real database checks were run directly against Supabase rather than assuming local dev fallback meant production worked.
3. **Human-only evidence:** Customer interviews, build-log history, and demo recordings cannot be generated by AI; template placeholders were left blank wherever real human input is required.

One concrete error I caught during review: the automated doc scaffold initially created three root files with **spaces** (`CUSTOMER CONVERSATIONS.md`, `LANDING COPY.md`, `UNIT ECONOMICS.md`) instead of the exact underscore names required by the assignment's automated filter, and left `MODEL_TIERS.md` blank. Checking each page of the PDF caught all of those, plus the PL/pgSQL `reserved_usd` collision in `supabase/schema.sql`.

## 5. Self-rating (1–10) and reasoning

- **Discipline (5/10):** Commits landed on 3 distinct calendar days (`Dec 15`, `Dec 18`, `Dec 20`) instead of the required 5+, so pacing fell short of starting steadily every day even though the final push closed major gaps.
- **Code quality (8/10):** Strict TypeScript, clean separation between intake/validation/cost-engine/storage, 36 passing automated tests across Node and Vitest, and green lint/type checks show solid structure.
- **Design sense (7/10):** Responsive mobile layout, 44px touch targets, clean lever chart without heavy chart libraries, and dynamic OG sharing card look cohesive, though mobile Lighthouse scores still need formal measurement.
- **Problem-solving (8/10):** Isolating the masked local-dev fallback and diagnosing both live Supabase Postgres error codes (`42501` and `42702`) directly fixed production blockers cleanly.
- **Product thinking (7/10):** Reversing INR back to USD, excluding retired DeepSeek R1 honestly, keeping email capture strictly after results, and labeling mocked social proof show honest judgment, though real customer interviews remain the biggest gap to close.

One concrete improvement area: run customer discovery and measure mobile Lighthouse scores on day 1–2 rather than treating validation docs as final-day cleanup.
