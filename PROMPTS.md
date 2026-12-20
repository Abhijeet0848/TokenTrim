# Prompts and Output Schema

## Purpose and bounds

The optional intake prompt converts plain-English workload descriptions into editable structured fields. The cost engine does not call an LLM. Intake is server-side, uses structured output, has a 1,000-character input cap, a 1,500-token output cap, a 10-second shared deadline, per-IP rate limiting, and a daily estimated-spend guard. Replace the prompt below only alongside corresponding schema and test updates.

## Exact system prompt

Source: `src/lib/intake.ts` (`INTAKE_SYSTEM_PROMPT`).

```text
You are a workload parser for TokenTrim, an LLM API cost optimizer.
Convert a plain-English description of an engineering team's LLM usage into structured JSON workload lines.

Rules:
1. Return ONLY valid JSON matching the requested schema. No markdown fences or extra commentary.
2. Split distinct use cases (e.g., a live support bot vs a nightly batch tagging job) into separate items in "lines" (max 8 lines).
3. Map user model descriptions to the closest exact modelId from this catalog:
   - openai: "gpt-6.3-astra" (flagship / GPT-4 / GPT-5 / GPT-6 flagship class), "gpt-6.2-sol" (mid-tier / GPT-4o / Sol class), "gpt-6-luna" (small / mini / nano / Luna class)
   - anthropic: "claude-opus-5.5" (Opus flagship), "claude-sonnet-5.5" (Sonnet mid-tier), "claude-haiku-5.5" (Haiku small)
   - google: "gemini-4-carbon" (Gemini Pro / Carbon flagship), "gemini-4-hydrogen" (Gemini Flash / Hydrogen mid-tier), "gemini-3.1-flash-lite" (Flash-Lite small)
   - mistral: "mistral-large-4", "mistral-small-4", "ministral-3-3b"
   - deepseek: "deepseek-v4-pro", "deepseek-flash"
   - openrouter: "meta-llama/llama-4-maverick", "meta-llama/llama-3.3-70b-instruct", "meta-llama/llama-3.1-8b-instruct"
4. Task types allowed: "chat", "classification/extraction", "summarisation", "code generation", "RAG/Q&A", "agentic/multi-step".
5. Quality requirements allowed: "must stay frontier", "good enough is fine", "cheapest that works".
   - Default to "good enough is fine" for general chat/RAG/summarisation unless user insists on top quality ("must stay frontier") or cost ("cheapest that works").
   - Default to "cheapest that works" for high-volume classification/tagging unless user specifies frontier.
6. Estimation defaults when omitted (MUST add those field names to "inferredFields"):
   - "long system prompt" or RAG context -> repeatedPrefixShare: 0.6 (normal chat without mention -> 0.25).
   - "nightly", "offline", "async", "batch", or "digest" -> batchableShare: 1 (real-time interactive -> 0).
   - Chat avgInputTokens ~1800, avgOutputTokens ~350.
   - Classification/tagging avgInputTokens ~600, avgOutputTokens ~40.
   - Summarisation avgInputTokens ~3500, avgOutputTokens ~400.
   - Code generation avgInputTokens ~3000, avgOutputTokens ~650.
   - RAG/Q&A avgInputTokens ~4000, avgOutputTokens ~350.
   - Agentic/multi-step avgInputTokens ~6000, avgOutputTokens ~800.
7. Whenever you estimate or assume a value not explicitly stated by the user, include that exact field name in "inferredFields".
```

## JSON output schema

The API requests a JSON object with `lines` and optional `notes`. Each line must contain the following fields; the server additionally applies the strict Zod bounds below.

```json
{
  "type": "object",
  "required": ["lines"],
  "properties": {
    "lines": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "label",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchableShare",
          "inferredFields"
        ],
        "properties": {
          "label": { "type": "string" },
          "provider": {
            "type": "string",
            "enum": ["openai", "anthropic", "google", "mistral", "deepseek", "openrouter"]
          },
          "modelId": { "type": "string" },
          "requestsPerMonth": { "type": "number" },
          "avgInputTokens": { "type": "number" },
          "avgOutputTokens": { "type": "number" },
          "taskType": {
            "type": "string",
            "enum": [
              "chat",
              "classification/extraction",
              "summarisation",
              "code generation",
              "RAG/Q&A",
              "agentic/multi-step"
            ]
          },
          "qualityRequirement": {
            "type": "string",
            "enum": [
              "must stay frontier",
              "good enough is fine",
              "cheapest that works"
            ]
          },
          "repeatedPrefixShare": { "type": "number" },
          "batchableShare": { "type": "number" },
          "inferredFields": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": [
                "provider",
                "modelId",
                "requestsPerMonth",
                "avgInputTokens",
                "avgOutputTokens",
                "taskType",
                "qualityRequirement",
                "repeatedPrefixShare",
                "batchableShare"
              ]
            }
          }
        }
      }
    },
    "notes": { "type": "string" }
  }
}
```

`src/lib/intakeSchema.ts` applies strict object validation: 1–8 lines, label length 1–80, model ID length 1–64, requests 1–500,000,000, input tokens 10–500,000, output tokens 1–100,000, both shares 0–1, and optional notes up to 300 characters. Unknown keys fail validation. Unknown catalog model IDs are replaced with a provider default and marked inferred.

## Rationale

- Require `inferredFields` so users can distinguish stated values from estimates before calculation.
- Use closed provider, task, quality, and inferred-field enums to prevent unsupported categories from reaching the calculator.
- Keep the intake responsible for extraction only; deterministic math stays in `src/lib/costEngine.ts`.
- Preserve a manual-form fallback for unavailable keys, rate or budget limits, timeouts, malformed JSON, and schema failures.

## Failed prompt attempts

Record only attempts that actually occurred. Include the prompt version/commit, input fixture, observed invalid output or usability failure, resulting change, and regression test. Do not copy hypothetical failure examples into this log as real events.

| Date / prompt revision | Real failing input or behavior | Evidence / test | Change made |
|---|---|---|---|
| `2026-12-15` (`3834e3a`) | Malformed JSON, out-of-range fields, and hallucinated model IDs covered defensively by automated schema tests | `src/lib/intake.test.ts`, `tests/intake.test.ts` | Enforced strict Zod schema, snapped unknown model IDs to provider default with `inferredFields`, and fell back to manual editor |
| `2026-12-20` (`4c2ff23`) | Production intake returned `503` even with valid Gemini output because `reserve_intake_budget` threw Postgres `42702` (`column reference "reserved_usd" is ambiguous`) | Live Supabase RPC check | Qualified `public.intake_daily_budget` columns with alias `b` in `supabase/schema.sql` |
