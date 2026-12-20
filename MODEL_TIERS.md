# Model Quality Tiers

This matrix reflects the exact `taskCapabilities` scores in [`src/data/models.ts`](src/data/models.ts) (checked **2026-12-20**). Scores are `3` = frontier (`must stay frontier`), `2` = capable (`good enough is fine`), `1` = economy (`cheapest that works`), and `0` = excluded for that task.

> **Evidence caveat:** Tier placements are product-catalog judgment anchored to each provider's published model tiering and pricing pages below. They are **not** scores from an identical cross-vendor eval suite run by TokenTrim; teams should validate recommended models on a sample of their own prompts before migrating traffic.

## Capability matrix (by task type & quality requirement)

| Task type | Must stay frontier (rank 3) | Good enough is fine (rank ≥ 2) | Cheapest that works (rank ≥ 1) |
|---|---|---|---|
| `chat` | `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `mistral-large-4`, `deepseek-v4-pro` | Adds `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-small-4`, `deepseek-flash`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `ministral-3-3b`, `meta-llama/llama-3.3-70b-instruct`, `meta-llama/llama-3.1-8b-instruct` |
| `classification/extraction` | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5.5`, `claude-sonnet-5.5`, `gemini-4-carbon`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-v4-pro`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash`, `meta-llama/llama-3.3-70b-instruct` | Adds `ministral-3-3b`, `meta-llama/llama-3.1-8b-instruct` |
| `summarisation` | `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5.5`, `claude-sonnet-5.5`, `gemini-4-carbon`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-v4-pro`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash` | Adds `ministral-3-3b`, `meta-llama/llama-3.3-70b-instruct`, `meta-llama/llama-3.1-8b-instruct` |
| `code generation` | `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `deepseek-v4-pro` | Adds `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-flash`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `meta-llama/llama-3.3-70b-instruct` *(excludes `ministral-3-3b`, `llama-3.1-8b-instruct`)* |
| `RAG/Q&A` | `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `mistral-large-4`, `deepseek-v4-pro` | Adds `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-small-4`, `deepseek-flash`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `ministral-3-3b`, `meta-llama/llama-3.3-70b-instruct`, `meta-llama/llama-3.1-8b-instruct` |
| `agentic/multi-step` | `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `deepseek-v4-pro` | Adds `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-flash`, `meta-llama/llama-4-maverick` | Adds `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4` *(excludes `ministral-3-3b`, `llama-3.3-70b-instruct`, `llama-3.1-8b-instruct`)* |

## Provider documentation sources

All active rate cards and model tier placements were checked on **2026-12-20**:

- **OpenAI** (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna`): [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)
- **Anthropic** (`claude-opus-5.5`, `claude-sonnet-5.5`, `claude-haiku-5.5`): [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- **Google Gemini** (`gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-3.1-flash-lite`): [Gemini API pricing](https://aistudio.google.com/docs/pricing), [Gemini 3.1 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite)
- **Mistral AI** (`mistral-large-4`, `mistral-small-4`, `ministral-3-3b`): [Mistral pricing](https://docs.mistral.ai/inference/pricing)
- **DeepSeek** (`deepseek-v4-pro`, `deepseek-flash`): [DeepSeek models & pricing](https://api-docs.deepseek.com/quick_start/pricing/) *(retired `deepseek-r1` reference: [retirement notice](https://api-docs.deepseek.com/news/news260424/))*
- **OpenRouter (hosted Llama)**: [Llama 4 Maverick](https://openrouter.ai/meta-llama/llama-4-maverick), [Llama 3.3 70B Instruct](https://openrouter.ai/meta-llama/llama-3.3-70b-instruct), [Llama 3.1 8B Instruct](https://openrouter.ai/meta-llama/llama-3.1-8b-instruct)

## Tier definitions

- **Must stay frontier (rank 3):** Flagship models retained when accuracy, tool-use reliability, or multi-step reasoning risk outweighs cost savings.
- **Good enough is fine (rank ≥ 2):** Mid-tier or strong small models suited for general production tasks where occasional nuance trade-offs are acceptable.
- **Cheapest that works (rank ≥ 1):** Economy models allowed for high-volume, bounded tasks (such as classification, tagging, or simple chat), with exclusions (`rank = 0`) where small models are unreliable (e.g., code generation and agentic workflows).

## Judgment notes

1. **Structured tasks get a 1-tier boost over open-ended tasks:** Mid-tier models (`gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`) and `llama-4-maverick` are rated `3` on `classification/extraction` and `summarisation`, allowing cost-saving recommendations even under "must stay frontier" when task scope is narrow.
2. **Conservative exclusions for small models:** `ministral-3-3b` and `llama-3.1-8b-instruct` are excluded (`0`) from `code generation` and `agentic/multi-step`; `llama-3.3-70b-instruct` is excluded from `agentic/multi-step`.
3. **DeepSeek R1 retired:** `deepseek-r1` (`deepseek-reasoner`) was retired on 2026-07-24 and is marked `pricingStatus: "retired"` so it is excluded from new dropdown choices and recommendations. DeepSeek's direct catalog therefore has 2 active SKUs instead of an invented third entry.
4. **Known gaps:** No TokenTrim-run task evaluation dataset is included yet, and OpenRouter host routing can change actual latency/pricing compared to the single named upstream host recorded per Llama entry. Data-residency requirements (especially for DeepSeek) are flagged in model trade-off notes.
5. **Recommended review cadence:** Re-check model IDs, pricing pages, and capability ranks monthly or after any major provider model launch.
