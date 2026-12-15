# Go-To-Market Plan (GTM)

## Target User & Moment of Need

**Exact Target User:** **VP of Engineering, Head of AI, or Staff/Founding Engineer** at a **Seed-to-Series B B2B SaaS company (10–80 employees)** running 2+ LLM features in production and spending **$2,500–$35,000/month** on OpenAI or Anthropic.

**The Trigger Moment:** It happens on the **1st–5th of the month** when the founder or CFO forwards the OpenAI/Anthropic invoice in Slack with *"Wait, why did our AI bill jump 45% this month?"* That engineer opens Google or Hacker News searching for `"how to reduce OpenAI API bill"`, `"prompt caching vs batch API calculator"`, or `"cheaper alternative to Opus for classification"`. They do not want to book a sales call yet—they need defensible numbers they can screenshot for Friday's engineering sync.

## Where They Spend Time Online

1. **Hacker News (`news.ycombinator.com`):** Specifically "Show HN" posts with benchmarks, honest trade-offs, and open methodology.
2. **Focused Engineering Discords & Slacks:** Latent Space Discord, AI Engineer / MLOps Community Slack, LangChain & LlamaIndex Discords, and YC Bookface/founder Slack channels.
3. **Practitioner Newsletters & X Lists:** *Latent Space*, *Ben's Bites*, *The Pragmatic Engineer*, and FinOps/AI infra builders on X (e.g., Simon Willison, Swyx, Hamel Husain threads on model evals and inference cost).

## Getting the First 100 Users in 30 Days ($0 Paid Budget)

- **Days 1–7 (Direct Seeding & Tear-Downs):** Publish 3 public benchmarked "teardown" reports using TokenTrim's own shareable URLs (e.g., *"What a 40k-chat support bot + 200k-ticket tagger actually costs in Dec 2026"*) and post them in MLOps Community Slack and Latent Space Discord. Ask 10 peer founders directly to paste their stack and critique the inferred defaults. Target: **25 users**.
- **Days 8–16 ("Show HN" + Interactive Thread):** Launch **"Show HN: TokenTrim – Deterministic LLM cost optimizer (AI only parses plain English, math is typed TS)"**. Engineers upvote tools that show their math and refuse to invent fake savings. Target: **+45 users**.
- **Days 17–30 (OSS Repo + Micro-Integrations):** Open-source the deterministic pricing/tier JSON + cost engine as a lightweight npm/GitHub package (`MODEL_TIERS.md` + `PRICING_SOURCES.md` always earn GitHub stars and inbound links from engineering blogs). DM 20 companies hiring for "AI Engineer" on YC Work at a Startup with a 2-line customized audit. Target: **+30 users (100+ total)**.

## Meterline's Unfair Distribution Channel

**Anonymous Aggregated Invoice & Routing Benchmarks ("State of LLM Overpay"):** Because Meterline operates a live routing gateway across customer traffic, only Meterline observes *real production token distributions* (e.g., average prefix cacheability by task type, real fallback rates from small models to frontier models). Publishing quarterly anonymized routing telemetry—and feeding those empirical prefix/split priors directly into TokenTrim's defaults—gives TokenTrim accuracy no static pricing spreadsheet can copy.

## Good Week-1 Numbers

- **150+ unique visitors** from Show HN / Discord / X
- **60+ generated reports** (40% visitor-to-report completion)
- **12+ shared report URLs** copied or tweeted (`20%` viral share rate)
- **8+ email captures**, including **2–3 high-savings leads (>$1,000/mo)** requesting a Meterline walkthrough.
