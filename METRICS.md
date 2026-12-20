# Product Metrics Plan

*Note: This is an instrumentation plan for a low-frequency lead-generation tool. Most teams audit their LLM bill a few times a year, so **DAU (daily active users) is the wrong metric** — success depends on completed, trusted audits that convert into qualified conversations.*

## North Star metric

**Weekly Qualified Savings Reports Shared or Saved (WQSR):** the number of unique reports per week that (a) have at least **$1,000/month in modeled total savings** (Meterline's ICP threshold) and (b) result in either a **copied/shared `/r/[id]` link** or a **consented email submission**.

Why this metric: raw page views reward clickbait, and total reports generated reward trivial toy tests. Requiring both high savings potential and a deliberate save/share action confirms the visitor trusted the deterministic math enough to bring it to a teammate or ask Meterline for a follow-up.

## Three input metrics that drive it

1. **Workload-to-Report Completion Rate** (`reports_generated / unique_workload_starts`): measures whether the plain-English AI intake + manual review flow removes friction instead of dropping users at token counts.
2. **High-Savings ICP Share** (`reports_with_savings_gte_1000 / reports_generated`): tracks whether our acquisition channels (`GTM.md`) are reaching teams with real LLM bills instead of hobbyists.
3. **Report-to-Save / Share Rate** (`(report_shared + lead_submitted) / reports_generated`): measures output trust — whether transparent lever order, linked sources, and the dynamic OG card persuade users to act.

## What to instrument first

Add lightweight, privacy-safe server/client events (never logging raw prompt descriptions, email addresses, company names, or API keys):
- `intake_submitted` (`status`: ok / fallback, `reason_category`)
- `intake_fallback` (`reason`: timeout / schema_error / rate_limit / budget_cap / disabled)
- `report_generated` (`line_count`, `savings_tier`: `already_efficient` / `mid` / `high_savings`)
- `report_shared` (`channel`: copy_link / x_share)
- `lead_submitted` (`spend_band`, `alert_only`)

Verify counts against Supabase `reports` and `leads` row counts weekly to catch dropped client events or bot inflation.

## Pivot threshold

After **200 completed reports** (or **30 days** post-launch, whichever comes first):
- If **Report-to-Save/Share Rate < 8%** *or* **ICP email-lead rate on high-savings reports < 5%**, treat the current positioning as invalidated and change direction — starting with user interviews on why they didn't trust or act on the report (e.g., missing benchmark evals, reluctance to switch providers, or inaccurate assumed token counts).
- If **AI intake fallback rate > 20%**, pause growth posts and fix intake reliability before driving more traffic.
