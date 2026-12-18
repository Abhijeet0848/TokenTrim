# Architecture

## System Diagram

```mermaid
flowchart TD
  U[Visitor Browser] -->|1. Plain-English text| API_I[POST /api/intake]
  API_I -->|Atomic Supabase rate limit + reserved $5/day cap| GUARD[Abuse & Budget Guard]
  GUARD -->|Valid & under cap| GEM[Gemini 3.1 Flash-Lite JSON Schema]
  GEM -->|Validated WorkloadLine[]| U
  GUARD -->|Disabled / Cap hit / Error| FB[Fallback to Manual Editor]
  FB --> U

  U -->|2. Review & edit lines - persisted in localStorage| API_R[POST /api/reports]
  API_R -->|Zod validation| ENG[Deterministic Cost Engine]
  ENG -->|Model Tiers & Rate Cards| API_R
  API_R -->|Store public-safe snapshot| DB[(Supabase Postgres / Local Store)]
  API_R -->|Return /r/:id| U

  U -->|3. View /r/:id + dynamic OG preview| SSR[Next.js SSR /r/:id + opengraph-image.tsx]
  SSR --> DB

  U -->|4. Optional Email / Lead Form| API_L[POST /api/leads]
  API_L -->|Rate limit + Zod| DB
  API_L -->|Transactional email| RES[Resend API]
```

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI):** The visitor types a freeform description (<= 1,200 chars) on `/` and clicks *Extract Workload Fields*. `/api/intake` checks IP rate limits and the daily spend cap, calls Gemini 3.1 Flash-Lite with `responseMimeType: "application/json"`, validates the response against `intakeResponseSchema`, snaps any unknown model IDs to valid catalog entries, and returns `WorkloadLine[]` with `inferredFields` tagged.
2. **Human Review & Local Persistence:** The extracted lines populate `WorkloadBuilder`, which displays yellow `Inferred` badges and saves state automatically to `localStorage` (`tokentrim_workload_v1`). If AI intake fails, times out (15s), or is turned off, the user edits the exact same manual form seamlessly.
3. **Deterministic Cost Calculation:** Clicking *See My Cost Breakdown* sends `lines` to `POST /api/reports`. The server validates inputs with `workloadInputArraySchema` and runs `calculateWorkloadReport()` in `src/lib/cost-engine.ts` — 100% deterministic TypeScript with zero AI calls.
4. **Public Shareable Report:** `savePublicReport()` writes only the anonymous `workloadLines` and `summary` to Supabase (`reports` table) under a random 8-char URL-safe ID, then redirects to `/r/[id]`.
5. **Dynamic OG & Lead Capture:** `/r/[id]` renders SSR metadata plus a dynamic 1200x630 PNG via `src/app/r/[id]/opengraph-image.tsx`. After seeing results, the visitor can enter their email (plus optional company, role, spend band) via `POST /api/leads`, which writes to the private `leads` table and triggers a transactional email via Resend.

## Stack Choice Justification

- **Next.js (App Router) + TypeScript:** Gives us server-side API routes (keeping `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY` completely out of the client bundle), SSR for shareable `/r/[id]` pages so social crawlers read meta tags immediately, and built-in `next/og` (`ImageResponse`) for dynamic Open Graph cards without spinning up a separate image service.
- **Tailwind CSS + Pure SVG/CSS Charts:** Keeps the client JavaScript bundle minimal so mobile Lighthouse Performance stays >= 85 while delivering crisp responsive typography and tabular monospace numbers.
- **Supabase Postgres + Resend:** Zero-ops managed Postgres with Row Level Security locking out anonymous reads/writes (only server routes with the service role access `leads`), paired with Resend's simple transactional email API and generous free tier. Includes a local JSON file adapter in dev so the app runs cleanly without external secrets.

## Bounding LLM Cost and Latency

1. **Strict Input Cap:** `MAX_INTAKE_INPUT_CHARS = 1200` (~350 input tokens max).
2. **Strict Output Cap:** `maxOutputTokens: 1500` on `gemini-3.1-flash-lite` (~$0.0005–$0.002 per request).
3. **Per-IP Rate Limit:** Intake (12), report creation (25), and lead capture (5) requests per 15-minute window are enforced by atomic Supabase RPCs in production; local development uses in-memory limits.
4. **Hard Daily Budget Circuit Breaker:** Production atomically reserves `$0.005` for each outbound Gemini attempt in a UTC-dated Supabase row before sending it. Reservations are never released, so concurrent serverless instances cannot exceed the configured daily reservation limit (hard-capped at `$5`); when the cap is reached, the route returns `503 fallbackToManual: true`. Only the two documented Flash-Lite model IDs are allowed by the guard. Local development uses an in-memory equivalent.
5. **Bounded Latency:** One 15-second deadline covers both the primary model and fallback. The SDK receives an abort signal when the deadline expires; the provider may still charge for work already accepted.

## Scaling to 10,000 Reports per Day

At 10,000 reports/day (~7 req/min average, ~50 req/min peak), three bottlenecks in the current MVP would need upgrades:

1. **Distributed Rate Limiting & Spend Counter:** The production MVP already uses atomic Supabase RPCs for globally shared per-IP windows and daily intake reservations. At higher throughput, move these hot counters to **Upstash Redis** atomic `INCR`/`EXPIRE` operations and retain the same fail-closed budget invariant.
2. **Database Connection & Caching:** Enable Supabase connection pooling (Supavisor) and add `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` on `/r/[id]` and `/r/[id]/opengraph-image` since saved reports are immutable snapshots—offloading 95%+ of repeated viral link clicks to Vercel's CDN.
3. **Async Email Queue:** Move Resend email dispatch off the `/api/leads` critical path into a lightweight background queue (e.g., Upstash QStash or Vercel `waitUntil`) so lead form submission responds in <100ms even if the email provider spikes in latency.
