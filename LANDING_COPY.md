# Landing Page Copy

## Hero

- **Headline (8 words; maximum 10):** Estimate LLM spend. Find room to save.
- **Subheadline (18 words; maximum 25):** Describe your workloads, review the assumptions, and compare deterministic cost scenarios before changing your production stack.
- **Primary CTA:** Calculate my savings
- **Secondary CTA:** Fill example workload

## Trust and social proof

> **MOCKED SOCIAL PROOF — ILLUSTRATIVE ONLY, NOT A REAL CUSTOMER QUOTE. Replace with a consented, verifiable quote or remove before publishing.**
>
> `[PLACEHOLDER FOR A REAL, PERMISSIONED CUSTOMER QUOTE AND ATTRIBUTION]`

## Product proof points

- Deterministic TypeScript cost engine with sequential lever order (downgrade → caching → batch → routing → assumed 20% committed capacity) so dollars are never double-counted; see [`ARCHITECTURE.md`](ARCHITECTURE.md).
- Covers 6 providers (17 active models + 1 retired legacy entry) with source links checked on 2026-12-20 in [`PRICING_SOURCES.md`](PRICING_SOURCES.md).
- Public share reports (`/r/[id]`) strip email and company details by storing them in a separate private `leads` table with RLS enabled in [`supabase/schema.sql`](supabase/schema.sql).

## Frequently asked questions

### Is my data stored?

If you create a shareable report, its workload inputs and calculated results are stored for the public report link. If you submit the optional lead form, your email and optional company details are stored separately from the public report. Do not include secrets or sensitive prompt content in workload descriptions.

### How accurate is this?

The calculation is deterministic for the supplied inputs and current catalog, but some catalog prices and discount assumptions may need verification. Check linked official provider pricing and validate quality, cache, and batch eligibility for your workload before acting on an estimate.

### Does an AI calculate my costs?

No. Optional AI intake helps turn a plain-English description into editable workload fields. The cost calculations and recommendations are produced by deterministic TypeScript code.

### Do I need an account?

No login is required to use the calculator or view a shared report link.

### Can I share a report?

Yes. The public report shows workload and savings details but excludes email and company information. Anyone with the link may be able to view its workload details, so avoid entering confidential data.
