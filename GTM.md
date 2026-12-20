# Go-to-Market Plan

*Note: All channel targets and week-1 numbers below are pre-launch planning estimates, not measured results.*

## Exact target user

A **Head of Engineering, Founding Engineer, or CTO at a Seed-to-Series B SaaS startup (8–60 employees)** running 1–4 production LLM features (support chat, document extraction, RAG, or nightly tagging) with **$2,000–$25,000/month in OpenAI or Anthropic spend**. They own the API invoice, report gross margin to founders or investors, and do not have a dedicated FinOps or ML-infra team.

## The moment they need TokenTrim

Two triggers create urgency:
1. **Invoice shock:** Monthly API spend jumps after a traffic spike, a new feature launch, or context growth, and leadership asks why AI gross margins dropped before a board update.
2. **New model launch:** A major model family drops and the team suspects they are overpaying on frontier models for routine classification or summarization, without a quick way to model caching and batch discounts together.

They search phrases like *"OpenAI vs Anthropic API cost calculator"*, *"LLM prompt caching savings estimator"*, *"cut GPT API bill without hurting quality"*, or ask in founder Slack groups how peers are reducing token spend.

## Where they spend time online

- **Communities:** Hacker News ("Show HN"), `r/LocalLLaMA`, `r/OpenAI`, `r/SaaS`, AI Engineer Discord, LangChain and Vercel Discord servers.
- **Newsletters:** TLDR AI, Latent Space, Ben's Bites, The Batch, Pragmatic Engineer.
- **X / LinkedIn lists:** Indie SaaS founders sharing burn/API bills, AI engineering leads, LLM infra builders (router, eval, and observability accounts).

## First 100 users in 30 days ($0 paid budget)

- **Days 1–7 (Direct warm outreach — target: 20 users):** Message 40 engineering leads and founders in LinkedIn/Discord/alumni circles with a pre-filled TokenTrim example matching their public AI feature (no login required), asking them to sanity-check the assumptions rather than pitching Meterline.
- **Days 8–14 (Show HN + teardown post — target: 45 users):** Publish a technical teardown titled *"Why naive caching + batch calculators double-count your LLM savings"* linking to TokenTrim's open, deterministic lever order (`downgrade → caching → batch → routing → committed capacity`). Post to Show HN and relevant Discord showcase channels following community rules.
- **Days 15–22 (Shareable report loop — target: 20 users):** Every saved report generates a privacy-safe `/r/[id]` link with a dynamic Open Graph savings card for Slack, X, and internal CFO updates. Encourage early users to drop their anonymized report card in threads comparing model costs.
- **Days 23–30 (Partner and newsletter pitches — target: 15 users):** Pitch the free calculator as a practical utility link to 5 boutique AI engineering newsletters (TLDR AI, Latent Space) and 3 fractional CTO / AI-audit consultants who regularly review client invoices.

## One distribution channel only Meterline could use

**Outbound invoice-benchmarking through Meterline's existing routing-gateway prospects and capacity waitlist.** Because Meterline sells committed-use API capacity and sees aggregate, anonymized traffic patterns across providers, only Meterline can proactively send prospects a personalized *"you're sending ~X% of simple extraction traffic to frontier models — preview your savings without sharing a prompt"* report link and follow up automatically whenever a provider drops list pricing.

## What good week-1 numbers look like (targets)

- **120–200** landing page visits from warm outreach and community posts
- **50+** completed cost reports (≥ 40% landing-to-report rate)
- **12+** copied/shared `/r/[id]` links
- **10+** email captures (leads)
- **3–5** high-savings (`>$1,000/mo`) reports requesting a Meterline review call
