# Architecture

## System diagram

```mermaid
flowchart TD
  Visitor[Visitor browser] --> Intake[Optional plain-English intake]
  Intake --> APII[POST /api/intake]
  APII --> Guard[Input validation, IP limit, daily spend guard]
  Guard --> Gemini[Gemini structured-output request]
  Gemini --> Zod[Zod validation and normalization]
  Zod --> Review[Editable workload form with inferred-field markers]
  Guard -->|Unavailable, invalid, timed out, or over budget| Manual[Manual workload form]
  Zod --> Review
  Manual --> Review
  Review --> Local[Browser localStorage draft]
  Review --> ReportAPI[POST /api/reports]
  ReportAPI --> Engine[Deterministic TypeScript cost engine]
  Engine --> Models[Model catalog and assumptions]
  ReportAPI --> PublicDB[(Public-safe report record)]
  ReportAPI --> PublicPage[Public /r/id page and OG image]
  PublicDB --> PublicPage
  PublicPage --> Lead[Optional lead form]
  Lead --> PrivateDB[(Private lead record)]
  Lead --> Email[Resend transactional email]
```

## Data flow: plain-English input to report

1. **Input:** A visitor describes one or more LLM workloads, or enters them manually. AI intake is optional.
2. **Extraction and review:** `POST /api/intake` validates request length and limits, calls Gemini with a structured-output schema, validates the response with Zod, and marks inferred fields. Failures return a manual-form fallback.
3. **Calculation:** `POST /api/reports` validates workload fields and model/provider pairs, then calls the deterministic `calculateWorkloadReport()` engine. No LLM is used in cost calculations.
4. **Persistence:** The public report stores workload lines and computed results. Contact details are stored separately in the private lead table linked by report ID. Local development can use a JSON store.
5. **Sharing:** `/r/[id]` reads only public-safe report fields for page content, metadata, and the dynamic Open Graph image. The report intentionally contains workload information; do not share sensitive prompts or proprietary data.
6. **Lead follow-up:** After results, an optional lead submission is validated, stored privately, and emailed a share link. Email delivery and service configuration must be tested in the deployment environment.

## Stack rationale

- **Next.js App Router and TypeScript:** Server routes keep provider credentials off the client; the report route supports server-rendered share metadata and an on-demand Open Graph image.
- **React and Tailwind CSS:** Existing components support the editable workload form and responsive result presentation.
- **Zod:** Shared schemas validate workload input and structured AI output at runtime.
- **Supabase Postgres:** Production persistence and atomic shared rate/budget guards; local development has a JSON persistence fallback.
- **Gemini and Resend:** Gemini is limited to optional structured extraction; Resend is used for transactional report email. Both require server-side secrets.
- **Testing:** Node’s built-in test runner remains for existing tests, and Vitest runs the dedicated `tests/` suite. CI executes both through `npm test`.

## LLM cost and latency bounds

- Intake text limit: **1,000 characters**.
- Intake rate limit: **10 requests per IP per hour**.
- Structured response maximum: **1,500 output tokens per provider attempt**.
- Deadline: **10 seconds total** across the primary and fallback request attempts.
- Daily estimated-spend guard: **$5 maximum**. Reservations use token estimates and guard prices; this is a limit on the app’s estimate, not a guarantee of upstream billing.
- A timeout or invalid output returns a manual-form fallback. An upstream provider may still charge for work accepted before cancellation.

## Scaling plan for 10,000 reports/day

Ten thousand reports per day averages about **7 reports per minute**; actual peak traffic has not yet been load-tested and must be measured before sizing infrastructure. First, load-test report creation, public report reads, rate-limit RPCs, and OG generation with representative payloads to capture peak requests/second, p95 latency, database connection count, and error rate before choosing capacity.

Keep report writes small and indexed by public ID; use Supabase connection pooling and inspect query latency. Cache immutable public report responses and OG images at the CDN, while ensuring cache keys never include private lead data. Monitor storage growth, index/query plans, RPC contention, and email-provider failures.

If Postgres counters become a measured bottleneck, move rate-limit and budget reservations to an atomic shared store such as Redis without weakening the global daily cap. Move email delivery to a durable queue if it affects request latency. Add horizontal application capacity only after load tests identify the application tier as the constraint. Define alert thresholds and a rollback plan from observed production baselines rather than guessed thresholds.
