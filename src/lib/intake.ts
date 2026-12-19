import { MODELS, getModelById, getModelsByProvider, ProviderId } from "./models";
import { WorkloadLine } from "./schemas";
import { intakeResponseSchema } from "./intakeSchema";

export const INTAKE_SYSTEM_PROMPT = `You are a workload parser for TokenTrim, an LLM API cost optimizer.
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
7. Whenever you estimate or assume a value not explicitly stated by the user, include that exact field name in "inferredFields".`;

export interface ParsedIntakeResult {
  lines: WorkloadLine[];
  notes?: string;
}

const DEFAULT_FALLBACK_MODEL_BY_PROVIDER: Record<ProviderId, string> = {
  openai: "gpt-6.2-sol",
  anthropic: "claude-sonnet-5.5",
  google: "gemini-4-hydrogen",
  mistral: "mistral-small-4",
  deepseek: "deepseek-flash",
  openrouter: "meta-llama/llama-3.3-70b-instruct",
};

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export function validateAndNormalizeIntakeJson(rawText: string): ParsedIntakeResult {
  const cleaned = stripMarkdownFences(rawText);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new Error("Model output was not valid JSON.");
  }

  const result = intakeResponseSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new Error(
      `Schema validation failed: ${result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`
    );
  }

  const normalizedLines: WorkloadLine[] = result.data.lines.map((line, index) => {
    let validModel = getModelById(line.modelId);
    if (validModel?.pricingStatus === "retired") validModel = undefined;
    const inferredSet = new Set(line.inferredFields);

    if (!validModel) {
      const providerModels = getModelsByProvider(line.provider);
      const fallbackId = DEFAULT_FALLBACK_MODEL_BY_PROVIDER[line.provider];
      validModel =
        providerModels.find((m) => m.id === fallbackId) ??
        providerModels[0] ??
        MODELS[0];
      inferredSet.add("modelId");
    }

    return {
      id: `intake-${Date.now()}-${index + 1}`,
      label: line.label,
      provider: validModel.provider,
      modelId: validModel.id,
      requestsPerMonth: Math.round(line.requestsPerMonth),
      avgInputTokens: Math.round(line.avgInputTokens),
      avgOutputTokens: Math.round(line.avgOutputTokens),
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixShare: line.repeatedPrefixShare,
      batchableShare: line.batchableShare,
      inferredFields: Array.from(inferredSet),
    };
  });

  return {
    lines: normalizedLines,
    notes: result.data.notes,
  };
}
