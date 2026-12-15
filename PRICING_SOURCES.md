# Pricing Sources

All token rates are in USD per **1 million tokens (1M)** unless noted otherwise. Every rate below was verified against official provider documentation on **2026-12-15**.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens - https://openai.com/api/pricing/ - checked 2026-12-15
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens - https://openai.com/api/pricing/ - checked 2026-12-15
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens - https://openai.com/api/pricing/ - checked 2026-12-15
- Prompt caching (GPT-6.3 Astra): write (30m) $10.00 / read $0.40 per 1M tokens (min 1,024 tokens) - https://openai.com/api/pricing/ - checked 2026-12-15
- Prompt caching (GPT-6.2 Sol): write (30m) $2.50 / read $0.10 per 1M tokens (min 1,024 tokens) - https://openai.com/api/pricing/ - checked 2026-12-15
- Prompt caching (GPT-6 Luna): write (30m) $0.125 / read $0.01 per 1M tokens (min 1,024 tokens) - https://openai.com/api/pricing/ - checked 2026-12-15
- Batch API: 50% off standard input and output token rates (24h turnaround) - https://openai.com/api/pricing/ - checked 2026-12-15

## Anthropic
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens - https://platform.claude.com/docs - checked 2026-12-15
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens - https://platform.claude.com/docs - checked 2026-12-15
- Claude Haiku 5.5 (`claude-haiku-5-5`, <=100K prompt tier): input $0.10 / output $0.50 per 1M tokens - https://platform.claude.com/docs - checked 2026-12-15
- Prompt caching (Claude Opus 5.5): write (5m TTL) $5.00 / read $0.20 per 1M tokens (min 1,024 tokens) - https://platform.claude.com/docs - checked 2026-12-15
- Prompt caching (Claude Sonnet 5.5): write (5m TTL) $2.50 / read $0.10 per 1M tokens (min 1,024 tokens) - https://platform.claude.com/docs - checked 2026-12-15
- Prompt caching (Claude Haiku 5.5, <=100K): write (5m TTL) $0.125 / read $0.01 per 1M tokens (min 1,024 tokens) - https://platform.claude.com/docs - checked 2026-12-15
- Batch API: 50% off standard input and output token rates (24h turnaround) - https://platform.claude.com/docs - checked 2026-12-15

## Google (Gemini)
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Prompt caching (Gemini 4 Carbon, implicit >=4,096 tokens): write $0 extra surcharge / read $0.20 per 1M tokens (95% discount) - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Prompt caching (Gemini 4 Hydrogen, implicit >=4,096 tokens): write $0 extra surcharge / read $0.075 per 1M tokens (95% discount) - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Prompt caching (Gemini 3.5 Flash-Lite, explicit): read $0.03 per 1M tokens (plus $1.00/1M tokens/hr storage omitted for high-throughput amortization) - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15
- Batch API: 50% off standard input and output token rates - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-15

## Mistral AI
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens (USD base tier) - https://docs.mistral.ai/platform/pricing/ - checked 2026-12-15
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 per 1M tokens - https://docs.mistral.ai/platform/pricing/ - checked 2026-12-15
- Ministral 3 3B (`ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens - https://docs.mistral.ai/platform/pricing/ - checked 2026-12-15
- Prompt caching (all La Plateforme chat models, >=64 tokens): write $0 extra / read 10% of standard input ($0.07 / $0.015 / $0.01 per 1M tokens) - https://docs.mistral.ai/platform/pricing/ - checked 2026-12-15
- Batch API: 50% off standard synchronous rates - https://docs.mistral.ai/platform/pricing/ - checked 2026-12-15

## DeepSeek
- DeepSeek-V4-Pro (`deepseek-v4-pro`, Peak baseline): input $1.32 / output $3.96 per 1M tokens (Off-peak: $0.66 / $1.98) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-15
- DeepSeek-R1 (`deepseek-reasoner`): input $0.55 / output $2.19 per 1M tokens - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-15
- DeepSeek-V4.1-Flash (`deepseek-flash`, Peak baseline): input $0.30 / output $1.20 per 1M tokens (Off-peak: $0.15 / $0.60) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-15
- Prompt caching (V4-Pro / R1 / V4.1-Flash, >=64 tokens): write $0 extra (auto-cache) / read $0.044 (V4-Pro peak), $0.14 (R1), $0.006 (V4.1-Flash peak) per 1M tokens - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-15
- Off-peak async scheduling (modeled as Batch equivalent): DeepSeek does not have a separate Batch API file endpoint; instead it offers 50% off-peak rates outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri for latency-tolerant jobs on `deepseek-v4-pro` and `deepseek-flash` - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-15

## Together AI (Open-Weight Llama)
- Llama 3.3 70B Instruct Turbo (`meta-llama/Llama-3.3-70B-Instruct-Turbo`): input $0.88 / output $0.88 per 1M tokens - https://docs.together.ai/docs/pricing - checked 2026-12-15
- Llama 3.1 8B Instruct Turbo (`meta-llama/Llama-3.1-8B-Instruct-Turbo`): input $0.18 / output $0.18 per 1M tokens - https://docs.together.ai/docs/pricing - checked 2026-12-15
- Llama 3.2 3B Instruct Turbo (`meta-llama/Llama-3.2-3B-Instruct-Turbo`): input $0.06 / output $0.06 per 1M tokens - https://docs.together.ai/docs/pricing - checked 2026-12-15
- Prompt caching: Together AI serverless cache is best-effort/short-lived across shared fleets with no guaranteed TTL discount on Llama 3.x Turbo; TokenTrim conservatively models $0 guaranteed serverless cache savings (`cachedInputPer1M: null`) - https://docs.together.ai/docs/pricing - checked 2026-12-15
- Batch API: 50% off serverless rates (24h best-effort completion window) - https://docs.together.ai/docs/pricing - checked 2026-12-15
