# Landing Copy

## Hero Headline (8 words)
Stop paying frontier prices for routine LLM calls.

## Hero Subheadline (22 words)
Describe your LLM workload in plain English or enter volumes. Get a deterministic, zero-double-counting cost breakdown in 30 seconds.

## Primary CTA Copy
See My Cost Breakdown

*(Plain-English helper CTA: `Extract Workload Fields`)*

## Social Proof Block (Mocked)

> *Note: Illustrative mocked examples shown on the landing page and explicitly labeled `"Illustrative mocked examples"` in the UI.*

- **"We were sending 200k nightly ticket tags to a flagship model. Switching to batch + economy tier cut our bill by 84% in one sprint."** — *Priya N., VP Engineering (Mocked)*
- **"Seeing caching and batch separated cleanly convinced our CFO the numbers were real, not marketing fluff."** — *Daniel K., Founding Engineer (Mocked)*
- **"Took 45 seconds to paste our stack and share the report URL in Slack before our infra review."** — *Samira R., AI Product Lead (Mocked)*

## FAQ

### 1. Is my data stored?
Your workload form auto-saves locally in your browser. When you generate a report, only anonymous model choices, token volumes, and calculated savings are stored to create your shareable URL. If you optionally enter your email or company name afterward, it is stored privately and never shown on public report links.

### 2. How accurate is this?
Every per-token, cache-hit, and batch rate is pulled directly from official provider pricing pages (checked December 2026). Savings are calculated sequentially—model downgrade, then real-time prompt caching, then async batching, then complexity routing—so levers never double-count. Real-world token variance typically shifts final bills by ~5–10%.

### 3. Where do you use AI vs. deterministic code?
An LLM (Gemini) is used strictly as an optional parser to convert plain-English descriptions into editable structured fields. All pricing lookups, quality tier filtering, and savings math are 100% deterministic TypeScript.

### 4. What if I want to stay on frontier quality?
Select **"Must stay frontier"** on any workload line. TokenTrim will never recommend an economy model for that line—instead, it checks cheaper frontier models, prompt caching, batch pricing, and Meterline committed capacity.

### 5. What is Meterline?
Meterline is a fictional committed-capacity and LLM routing gateway created for this assignment. For high-savings workloads ($1,000+/mo), TokenTrim surfaces Meterline's flat 20% committed-capacity discount on top of your already-optimised spend.
