# Pricing Sources

Prices are USD per 1 million tokens unless specified. Each linked rate card was checked on **2026-12-20**. These are public list prices, not negotiated discounts or a guarantee of future pricing.

## OpenAI

| Model / pricing item | Official URL | Checked |
|---|---|---|
| GPT-6.3 Astra: input $8, output $40, cached input $0.40, 30-minute cache write $10 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-20 |
| GPT-6.2 Sol: input $2, output $10, cached input $0.10, 30-minute cache write $2.50 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-20 |
| GPT-6 Luna: input $0.10, output $0.50, cached input $0.01, 30-minute cache write $0.125 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-20 |
| Batch: 50% off standard token rates for supported models, including all three above; 24-hour processing window | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) | 2026-12-20 |

## Anthropic

| Model / pricing item | Official URL | Checked |
|---|---|---|
| Claude Opus 5.5: input $4, output $20, cached read $0.20, 5-minute cache write $5 | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-20 |
| Claude Sonnet 5.5: input $2, output $10, cached read $0.10, 5-minute cache write $2.50 | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-20 |
| Claude Haiku 5.5: input $0.10, output $0.50, cached read $0.01, 5-minute cache write $0.125 (prompts up to 100K tokens; higher rates apply above 100K) | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-12-20 |
| Message Batches: 50% discount on supported model usage; cache writes are also billed at the batch rate | [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) | 2026-12-20 |

## Google Gemini

| Model / pricing item | Official URL | Checked |
|---|---|---|
| Gemini 4 Carbon: input $4, output $20, cached input $0.20 | [Gemini API pricing](https://aistudio.google.com/docs/pricing) | 2026-12-20 |
| Gemini 4 Hydrogen: input $1.50, output $7.50, cached input $0.075 | [Gemini API pricing](https://aistudio.google.com/docs/pricing) | 2026-12-20 |
| Gemini 3.1 Flash-Lite: input $0.25, output $1.50, cached input $0.025 | [Gemini 3.1 Flash-Lite pricing](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) | 2026-12-20 |
| Batch API: 50% off standard token prices, with a 24-hour target turnaround. Explicit context-cache storage charges are not included in the calculator; Google models therefore receive no modeled cache savings. | [Gemini Batch API](https://aistudio.google.com/docs/batch-api), [Gemini API pricing](https://aistudio.google.com/docs/pricing) | 2026-12-20 |

## Mistral

| Model / pricing item | Official URL | Checked |
|---|---|---|
| Mistral Large 4: input $0.70, cached input $0.07, output $2.10; fresh cache writes modeled at standard input price | [Mistral pricing](https://docs.mistral.ai/inference/pricing), [Prompt caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) | 2026-12-20 |
| Mistral Small 4: input $0.15, output $0.60; no separate cached-input rate published | [Mistral pricing](https://docs.mistral.ai/inference/pricing) | 2026-12-20 |
| Ministral 3 3B: input $0.10, output $0.10; no separate cached-input rate published | [Mistral pricing](https://docs.mistral.ai/inference/pricing) | 2026-12-20 |
| Batch Processing: asynchronous requests receive a 50% discount | [Mistral Batch Processing](https://docs.mistral.ai/inference/batch-processing) | 2026-12-20 |

## DeepSeek

| Model / pricing item | Official URL | Checked |
|---|---|---|
| DeepSeek-V4-Pro: peak input $1.32, cache-hit input $0.044, output $3.96; off-peak rates are half | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/) | 2026-12-20 |
| DeepSeek-V4.1-Flash (`deepseek-flash`): peak input $0.30, cache-hit input $0.006, output $1.20; off-peak rates are half | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/) | 2026-12-20 |
| Off-peak schedule: 01:00–04:00 and 06:00–10:00 UTC, Monday–Friday, excluding Chinese public holidays; the calculator applies the discount only to the batchable share as an explicit scheduling assumption | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/) | 2026-12-20 |
| DeepSeek-R1 (`deepseek-reasoner`): retired on 2026-07-24. Historical rates were input $0.55, cache-hit input $0.14, output $2.19; this legacy record is excluded from new estimates. | [Retirement notice](https://api-docs.deepseek.com/news/news260424/), [R1 release and historical pricing](https://api-docs.deepseek.com/news/news250120/) | 2026-12-20 |

## Llama via hosted provider

OpenRouter's model pages list rates by upstream provider. The catalog records the named upstream rate below; actual routed costs can vary if routing chooses another host. No cache or batch discount is modeled.

| Model / pricing item | Official URL | Checked |
|---|---|---|
| Llama 4 Maverick via Parasail: input $0.35, output $1.00 | [OpenRouter Llama 4 Maverick](https://openrouter.ai/meta-llama/llama-4-maverick) | 2026-12-20 |
| Llama 3.3 70B Instruct via DeepInfra Turbo: input $0.10, output $0.32 | [OpenRouter Llama 3.3 70B](https://openrouter.ai/meta-llama/llama-3.3-70b-instruct) | 2026-12-20 |
| Llama 3.1 8B Instruct via DeepInfra: input $0.02, output $0.04 | [OpenRouter Llama 3.1 8B](https://openrouter.ai/meta-llama/llama-3.1-8b-instruct) | 2026-12-20 |

## Review notes

- **Pricing status:** Active rate cards in `src/data/models.ts` link to the source above and are marked verified with the same checked date. The retired DeepSeek-R1 price is retained only for old saved data.
- **Unresolved catalog limitation:** DeepSeek's current direct pricing page lists two active text-model IDs. The catalog does not invent a third DeepSeek SKU; the retired R1 entry is excluded from new choices and recommendations.
- **Calculator assumptions:** Meterline's 20% committed-capacity discount and the 60/40 routing split are assumptions, not provider prices or contractual offers. Google explicit-cache storage charges are excluded, so Google caching savings are not estimated.
- **Reviewer:** Repository maintainer (rate cards verified on 2026-12-20)
- **Next review date:** Monthly (recommended: 2027-01-20) or prior to financial decisions
