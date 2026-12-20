# Unit Economics

*Note: Figures below are explicit planning assumptions for Meterline's fictional business model — not audited revenue or actual customer invoices. TokenTrim itself is free.*

## What a converted customer is worth to Meterline

**Assumptions (high-savings ICP, `>$1,000/mo` modeled savings):**
- **Average customer LLM API spend routed through Meterline:** **$10,000/month** ($120,000/year pass-through spend).
- **Meterline take rate / gross margin on committed capacity + routing:** **15% gross margin** after wholesale capacity cost (e.g., Meterline negotiates ~32% below list, sells at 20% below list, keeps ~15% of routed billings net of infrastructure).
- **Annual gross profit per customer (ACV margin):** `$10,000 × 12 × 15% =` **$18,000/year** ($1,500/month gross profit).
- **Assumed average retention:** **24 months** (50% annual churn is pessimistic; ~3.5%/mo churn over 24 mo gives 2-year gross-profit LTV).
- **Estimated LTV (gross profit):** `$1,500 × 24 =` **$36,000**.

*(Revenue definition: only Meterline's margin/platform fee counts as ARR — never raw pass-through API spend.)*

## Variable cost to run TokenTrim (free lead magnet)

- **AI intake (Gemini 3.1 Flash-Lite):** ~$0.0005–$0.002 per intake call; hard-capped in code at **$5/day ($150/month max)** across all visitors.
- **Hosting & DB (Vercel + Supabase + Resend):** **~$25–$50/month** at early scale (<10k reports/mo), roughly **$0.005–$0.02 per report** blended.
- **Total monthly fixed + capped tool cost:** **≤ $200/month** before founder/sales time.

## Customer acquisition cost (CAC) by GTM channel

Assuming founder/engineer time valued at **$75/hour** and **$0 paid ad spend**:

| Channel (from `GTM.md`) | Monthly effort / cost | Expected paying customers | Estimated CAC |
|---|---|---|---|
| Warm outreach (Discord/LinkedIn) | 12 hrs × $75 = $900 | 1.0 | **~$900** |
| Show HN + technical teardown | 16 hrs × $75 = $1,200 | 1.5 | **~$800** |
| Shareable `/r/[id]` referral loop | 4 hrs × $75 = $300 + $50 hosting | 1.0 | **~$350** |
| Newsletters / fractional CTO partners | 8 hrs × $75 = $600 | 0.5 | **~$1,200** |
| **Blended early-stage** | **~$3,050/mo** | **~4.0** | **~$763** (+ ~2 hrs sales call/lead ≈ **~$1,200–$1,800** fully loaded) |

At **$1,500/mo gross profit** per customer, payback period is **~1.2 months** — far below the 12-month SaaS benchmark.

## Conversion rates needed to break even

At **$3,050/month** total GTM + tool cost and **$1,500/mo gross profit** per paying customer (ignoring multi-month LTV):
- Break-even needs just **~0.25 new paying customers/month** to cover hosting/LLM cap ($200/mo), or **~2.1 new paying customers/month** to cover fully loaded founder time ($3,050/mo).
- Working backward from **100 reports/month**:
  - Report → email lead: **15%** (15 leads)
  - Lead → qualified call booked (focusing on `>$1,000/mo` savings tier): **33%** (5 calls)
  - Call → paying customer: **40%** (**2 customers/month**) → **~2% report-to-customer** makes the funnel profitable on month-1 gross profit alone.
  - Sensitivity (half the close rate: **10% lead × 25% call × 25% close = 0.625%**): needs **~336 reports/month** to break even on $3,050/mo.

## What has to be true for $1M ARR in 18 months

At **$18,000 ARR per customer** (Meterline's 15% net margin on $10k/mo spend):
- **Required active paying customers:** `$1,000,000 / $18,000 ≈` **56 paying customers** (or ~**62 cumulative wins** assuming ~10% churn over 18 months).
- **Required pace:** **~3.5 new paying customers/month** over 18 months.
- **Required funnel at 1% report-to-customer conversion** (12% lead × 30% call × 28% close): **~350 qualified reports/month** (**~6,300 reports total**).
- **Core assumptions that must hold:** (1) average routed spend stays ≥$10k/mo, (2) Meterline actually delivers a reliable ≥20% discount off list while retaining 15% margin, (3) free TokenTrim reports earn enough trust to pull ~350–500 high-spend teams/month via SEO, Show HN, and `/r/[id]` sharing.
