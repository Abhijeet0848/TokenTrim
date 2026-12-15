# Unit Economics

## Value of a Converted Customer to Meterline

Meterline sells committed-use LLM capacity and an intelligent routing gateway. Assume an average qualified TokenTrim lead (flagged in the `>$1,000/mo savings` tier) currently spends **$8,000/month** on LLM APIs:

- **Post-optimisation + Meterline spend:** After self-serve optimization (~45% cut to $4,400/mo) and Meterline's flat **20% committed discount**, the customer pays Meterline **$3,520/month** (`$42,240/year` gross revenue).
- **Gross Margin Assumption:** Meterline buys wholesale committed GPU/provider capacity at ~35% below retail list prices and passes 20% to the customer, retaining a **15% gross margin on retail equivalent (~18.75% gross margin on billed revenue)**—roughly **$660/month** (`$7,920/year`) gross profit per customer.
- **Retention Assumption:** Average net logo retention of **18 months** (as AI usage volume grows faster than unit price deflation).
- **Customer Lifetime Value (LTV):** `$660/mo × 18 months` = **$11,880 LTV** per converted customer (conservative; ignores usage expansion).

## Customer Acquisition Cost (CAC) by GTM Channel

| Channel | Cost Components (30-Day Launch) | Expected Customers | Estimated CAC |
| :--- | :--- | :---: | :---: |
| **Show HN / Reddit / X Organic** | ~10 hrs founder/eng writing & replies ($750 opportunity cost) + ~$8 Gemini intake API spend | 2 | **~$379** |
| **Engineering Slacks / Discords + Teardowns** | ~12 hrs writing 3 teardown posts & feedback ($900 time) + $0 ad spend | 2 | **~$450** |
| **OSS Pricing/Tier Repo + Direct Audits** | ~8 hrs packaging & 20 tailored outbound audits ($600 time) | 1 | **~$600** |
| **Paid Retargeting (Future Month 3+)** | $50/click DevTools LinkedIn/X tests -> $150/lead | — | ~$1,500–$2,500 |

All organic channels yield an **LTV:CAC ratio of 19x–31x** (`$11,880 / ~$450`) and pay back CAC in **under 1 month** of gross profit (`$660/mo`).

## Funnel Conversion Rates Required for Profitability

Suppose our marginal cost to run TokenTrim per 1,000 visitors is **~$12 total** (Vercel hobby/pro bandwidth + Supabase free/pro + ~$5 Gemini intake + Resend free tier).
- If **35%** generate a report -> `350 reports`
- If **15%** of reports capture an email -> `52 leads`
- If **25%** of captured leads are `>$1,000/mo` high-savings accounts -> `13 qualified leads`
- If **20%** of qualified leads book a Meterline call -> `2.6 calls`
- If **35%** of calls close -> **~0.9 paying customers per 1,000 visitors** (`~$10,692` LTV vs `$12` infra cost + ~$400 founder time).
Even if overall `report -> call` drops to **3%** and `call -> customer` drops to **15%** (0.45% report-to-customer), 1 customer per 220 reports yields `$11,880` LTV, remaining profitable up to **$3,900 CAC** (3:1 LTV:CAC ceiling).

## Path to $1M ARR in 18 Months

Let's define **$1M ARR** as `$1,000,000` in annualized **net gross profit** (or `$1M` in annual recurring billed revenue—we show both):
1. **If $1M Billed ARR** (`$83,333/mo` customer spend through Meterline):
   - At `$3,520/mo` average customer spend (`$42,240/yr`), Meterline needs **24 active paying customers**.
   - At a conservative **1.0% report-to-paying-customer** conversion rate, TokenTrim must generate **2,400 completed reports** over 18 months (~133 reports/month, or ~4.5 reports/day) -> **~6,850 visitors total (~380 visitors/month)**. Very achievable via organic Show HN + OSS repo + monthly pricing updates.
2. **If $1M Gross Profit ARR** (`$83,333/mo` margin at `$660/mo` per customer):
   - Requires **127 paying customers**.
   - At **1.0% report-to-customer**, that requires **12,700 reports** over 18 months (**~705 reports/month**, ~2,000 monthly visitors).
   - **What must be true:** (a) Quarterly "State of LLM Pricing" viral reports keep organic top-of-funnel at >= 2,000 visitors/mo without paid ads, (b) shareable `/r/[id]` OG cards drive >= 15% referral traffic, and (c) self-serve onboarding lets `$1k–$5k/mo` teams activate Meterline's gateway in <15 minutes without heavy sales engineering.
