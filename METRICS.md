# Metrics

## North Star Metric

**Qualified High-Savings Reports Generated per Week (`Savings >= $1,000/mo`)**

*Why:* TokenTrim is a product-led lead-generation tool that engineers use 2–4 times a year (during invoice shocks or model launches)—not a daily habit app, so DAU/MAU is meaningless. A generated report with `>=$1,000/mo` in verified savings proves two things simultaneously: (1) the visitor found real, actionable product value without friction, and (2) the visitor matches Meterline's ideal customer profile for committed capacity.

## 3 Input Metrics That Drive the North Star

1. **Intake-to-Report Completion Rate (`% of landing visitors who run a report`):** Measures whether the plain-English parser and manual editor remove enough friction (especially token-estimation anxiety) to get visitors to an answer. Target: `>= 35%`.
2. **Shareable Link Creation / Copy Rate (`% of reports where the user copies /r/[id] or clicks Share on X`):** Drives the organic growth loop when engineers drop reports into Slack `#eng-infra` or X threads, lowering CAC toward zero. Target: `>= 20%`.
3. **High-Savings Lead Capture Rate (`% of >=$1k/mo reports that convert to an email + optional company/call request`):** Validates trust in our calculations—engineers only hand over their email *after* seeing results if the model tiers and non-double-counting math pass their sniff test. Target: `>= 25%` on high-savings reports.

## What I Would Instrument First

On Day 1 post-launch, instrument **4 funnel events** (using lightweight server-side event logging or PostHog without cookies):
1. `intake_parsed` (properties: `success: boolean`, `fallback_triggered: boolean`, `line_count`)
2. `report_generated` (properties: `report_id`, `line_count`, `current_monthly_spend`, `self_serve_savings`, `tier_classification`)
3. `share_clicked` (properties: `report_id`, `channel: "copy" | "x"`)
4. `lead_submitted` (properties: `report_id`, `tier_classification`, `alert_only`, `has_company`)

## What Number Would Make Me Change Direction

- **If `intake_parsed` fallback rate > 20% OR `intake -> report` completion < 15% after 200 visitors:** The plain-English parser or token-length form is still too frustrating. Action: add one-click **OpenAI/Anthropic usage CSV upload** (bonus feature) so engineers skip manual token guessing entirely.
- **If `high-savings lead capture` < 5% across 100 qualified reports:** Engineers find the savings numbers useful enough to compute, or distrust them, but don't see why they need Meterline vs. editing 2 lines of code themselves. Action: pivot the high-savings CTA from "Book a call for 20% off" to an instant **"Drop-in 1-line SDK / OpenRouter-style proxy key"** test.
