# Prompts & Output Schema

TokenTrim uses an LLM in **exactly one place**: `POST /api/intake` (`src/app/api/intake/route.ts`), which converts a user's plain-English workload description into structured JSON workload lines for human review before any cost calculation runs.

## Model & Configuration

- **Model:** `gemini-3.1-flash-lite` (with automatic fallback to `gemini-flash-lite-latest`; `GEMINI_MODEL` may select only one of these two budget-guarded IDs)
- **Temperature:** `0.1` (near-deterministic extraction)
- **Max Output Tokens:** `1500`
- **Structured Output Mode:** `responseMimeType: "application/json"` with `responseSchema` enforced at the Gemini API level, followed by strict `zod` validation (`intakeResponseSchema` in `src/lib/schemas.ts`).

## Full System Prompt (`src/lib/intake.ts`)

```text
You are a workload parser for TokenTrim, an LLM API cost optimizer.
Convert a plain-English description of an engineering team's LLM usage into structured JSON workload lines.

Rules:
1. Return ONLY valid JSON matching the requested schema. No markdown fences or extra commentary.
2. Split distinct use cases (e.g., a live support bot vs a nightly batch tagging job) into separate items in "lines" (max 8 lines).
3. Map user model descriptions to the closest exact modelId from this catalog:
   - openai: "gpt-6.3-astra" (flagship / GPT-4 / GPT-5 / GPT-6 flagship class), "gpt-6.2-sol" (mid-tier / GPT-4o / Sol class), "gpt-6-luna" (small / mini / nano / Luna class)
   - anthropic: "claude-opus-5.5" (Opus flagship), "claude-sonnet-5.5" (Sonnet mid-tier), "claude-haiku-5.5" (Haiku small)
   - google: "gemini-4-carbon" (Gemini Pro / Carbon flagship), "gemini-4-hydrogen" (Gemini Flash / Hydrogen mid-tier), "gemini-3.5-flash-lite" (Flash-Lite small)
   - mistral: "mistral-large-4", "mistral-small-4", "ministral-3-3b"
   - deepseek: "deepseek-v4-pro", "deepseek-r1", "deepseek-flash"
   - together: "llama-3.3-70b-turbo", "llama-3.1-8b-turbo", "llama-3.2-3b-turbo"
4. Task types allowed: "chat", "classification", "summarisation", "codegen", "rag", "agentic".
5. Quality requirements allowed: "frontier", "good_enough", "cheapest".
   - Default to "good_enough" for general chat/RAG/summarisation unless user insists on top quality ("frontier") or cost ("cheapest").
   - Default to "cheapest" for high-volume classification/tagging unless user specifies frontier.
6. Estimation defaults when omitted (MUST add those field names to "inferredFields"):
   - "long system prompt" or RAG context -> repeatedPrefixPct: 60 (normal chat without mention -> 25).
   - "nightly", "offline", "async", "batch", or "digest" -> batchablePct: 100 (real-time interactive -> 0).
   - Chat avgInputTokens ~1800, avgOutputTokens ~350.
   - Classification/tagging avgInputTokens ~600, avgOutputTokens ~40.
   - Summarisation avgInputTokens ~3500, avgOutputTokens ~400.
   - Code generation avgInputTokens ~3000, avgOutputTokens ~650.
   - RAG/Q&A avgInputTokens ~4000, avgOutputTokens ~350.
   - Agentic/multi-step avgInputTokens ~6000, avgOutputTokens ~800.
7. Whenever you estimate or assume a value not explicitly stated by the user, include that exact field name in "inferredFields".
```

## User Prompt Template

```text
Workload description:
"""
{userDescription}
"""
```

## Validated Output Schema (`src/lib/schemas.ts`)

```ts
export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  provider: z.enum(["openai", "anthropic", "google", "mistral", "deepseek", "together"]),
  modelId: z.string().min(1).max(64),
  requestsPerMonth: z.number().finite().min(1).max(500_000_000),
  avgInputTokens: z.number().finite().min(10).max(500_000),
  avgOutputTokens: z.number().finite().min(1).max(100_000),
  taskType: z.enum(["chat", "classification", "summarisation", "codegen", "rag", "agentic"]),
  qualityRequirement: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixPct: z.number().finite().min(0).max(95),
  batchablePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(
    z.enum([
      "provider",
      "modelId",
      "requestsPerMonth",
      "avgInputTokens",
      "avgOutputTokens",
      "taskType",
      "qualityRequirement",
      "repeatedPrefixPct",
      "batchablePct",
    ])
  ),
});
```

## Why It Was Written This Way & What Didn't Work

1. **Explicit model ID mapping table in the system prompt:** Early drafts let the model pick freeform model names. When users wrote *"GPT-4-class models"* or *"Claude Opus"*, the model emitted legacy or non-existent slugs (`gpt-4o`, `claude-3-5-sonnet`). Adding the explicit 18-model ID table *and* a deterministic server-side snap-to-provider-default fallback in `validateAndNormalizeIntakeJson` eliminated schema rejections on legacy model names.
2. **Task-specific token defaults instead of global defaults:** Initially we gave the prompt a single generic fallback (`1000 input / 200 output`). That produced wildly inaccurate baselines when a user pasted *"nightly job that tags 200k tickets"* (which really averages ~40 output tokens, not 200) or *"coding copilot"* (~3,000+ input tokens). Breaking defaults out by task type made inferred estimates realistic.
3. **`inferredFields` audit trail:** Early versions hid which values were guessed vs. explicitly stated, which broke user trust during review. Making `inferredFields` a required array lets the UI render yellow `Inferred` badges on every guessed field and clear the badge the moment the user edits that input.
