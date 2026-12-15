# Model Quality Tiers

TokenTrim classifies every model on a **0–3 capability scale per task type**:
- **3 (Frontier):** Meets `"must stay frontier"`
- **2 (Strong Mid-Tier):** Meets `"good enough is fine"`
- **1 (Economy):** Meets `"cheapest that works"`
- **0 (Not Recommended):** Excluded from recommendations for that task type

## Capability Matrix

| Model | Chat | Classification | Summarisation | Codegen | RAG / Q&A | Agentic | Primary Source |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **GPT-6.3 Astra** | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis Intelligence Index](https://artificialanalysis.ai) (~64 max effort); [SWE-bench](https://www.swebench.com) |
| **GPT-6.2 Sol** | 2 | 3 | 3 | 2 | 2 | 2 | [OpenAI API Docs](https://openai.com/api/pricing/) balanced production tier |
| **GPT-6 Luna** | 1 | 2 | 2 | 1 | 1 | 1 | [OpenAI API Docs](https://openai.com/api/pricing/) high-volume efficiency tier |
| **Claude Opus 5.5** | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai) (~58–59); [Anthropic Docs](https://platform.claude.com/docs) |
| **Claude Sonnet 5.5** | 2 | 3 | 3 | 2 | 2 | 2 | [Anthropic Docs](https://platform.claude.com/docs) speed + intelligence tier |
| **Claude Haiku 5.5** | 1 | 2 | 2 | 1 | 1 | 1 | [Anthropic Docs](https://platform.claude.com/docs) classification & routing tier |
| **Gemini 4 Carbon** | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai) & [Google AI Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| **Gemini 4 Hydrogen** | 2 | 3 | 3 | 2 | 2 | 2 | [Google AI Docs](https://ai.google.dev/gemini-api/docs/pricing) |
| **Gemini 3.5 Flash-Lite** | 1 | 2 | 2 | 1 | 1 | 1 | [Google AI Docs](https://ai.google.dev/gemini-api/docs/pricing) |
| **Mistral Large 4** | 3 | 3 | 3 | 2 | 3 | 2 | [Mistral AI Docs](https://docs.mistral.ai/platform/pricing/) & [Artificial Analysis](https://artificialanalysis.ai) (~26–38 index, top Cyber Index) |
| **Mistral Small 4** | 2 | 2 | 2 | 1 | 2 | 1 | [Artificial Analysis](https://artificialanalysis.ai) (fastest small-reasoning completion) |
| **Ministral 3 3B** | 1 | 1 | 1 | 0 | 1 | 0 | [Artificial Analysis](https://artificialanalysis.ai) (~1.4s TTFT edge tier) |
| **DeepSeek-V4-Pro** | 3 | 3 | 3 | 3 | 3 | 3 | [DeepSeek API Docs](https://api-docs.deepseek.com/quick_start/pricing) |
| **DeepSeek-R1** | 2 | 2 | 2 | 2 | 2 | 2 | [DeepSeek API Docs](https://api-docs.deepseek.com/quick_start/pricing) |
| **DeepSeek-V4.1-Flash** | 2 | 2 | 2 | 2 | 2 | 2 | [DeepSeek API Docs](https://api-docs.deepseek.com/quick_start/pricing) (Terminal Bench 4.1: 61.1, OSWorld V2.1: 83.3) |
| **Llama 3.3 70B Turbo** | 2 | 3 | 3 | 2 | 2 | 2 | [Meta / HuggingFace MMLU](https://huggingface.co) (86.0% 0-shot CoT) |
| **Llama 3.1 8B Turbo** | 1 | 2 | 1 | 1 | 1 | 0 | MMLU 69.4% (5-shot) / 73.0% (CoT) |
| **Llama 3.2 3B Turbo** | 1 | 1 | 1 | 0 | 1 | 0 | MMLU ~54.5%–62.1% edge classification tier |

## Where Engineering Judgment Was Applied

1. **Classification & Summarisation Promotion:** Mid-tier and top small models (`GPT-6 Luna`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `GPT-6.2 Sol`, `Sonnet 5.5`) are promoted one tier higher on `classification` and `summarisation` than on `codegen` or `agentic`. Public benchmarks show structured extraction and short-form summarisation saturate well before frontier reasoning models, so refusing to downgrade a ticket tagger off Opus/Astra would waste 90%+ of a team's budget.
2. **Excluding Tiny 3B Models from Codegen & Agentic Loops:** `Ministral 3 3B` and `Llama 3.2 3B` are set to `0` (not recommended) for `codegen` and `agentic` even when the user selects `"cheapest that works"`. In practice, 3B parameter models fail multi-tool JSON schema adherence and multi-file edits too often, causing retry loops that cost *more* than a slightly larger model.
3. **Mistral Large 4 on Agentic/Codegen:** Although Mistral Large 4 leads in multilingual enterprise compliance and Cyber Index, its aggregate Artificial Analysis score (~26–38) trails GPT-6.3 Astra (~64) and Claude Opus 5.5 (~58–59). We placed it at `2` (`good_enough`) for `codegen` and `agentic` so `"must stay frontier"` users on coding agents are not unexpectedly downgraded onto it.
4. **DeepSeek-V4.1-Flash Elevation:** Based on published December 2026 agentic benchmarks (Terminal Bench 4.1 ~61.1, OSWorld V2.1 ~83.3, THU-ResearchMath ~65.7), `deepseek-flash` performs at a strong mid-tier (`2`) across all six task categories despite economy pricing. We surface the PRC data-residency trade-off explicitly on every recommendation card.
