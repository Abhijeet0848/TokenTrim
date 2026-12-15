import { MODELS, getModelById, getModelsByProvider, ProviderId } from "./models";
import { intakeResponseSchema, WorkloadLine } from "./schemas";

export const INTAKE_SYSTEM_PROMPT = `You are a workload parser for TokenTrim, an LLM API cost optimizer.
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
  together: "llama-3.3-70b-turbo",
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
      repeatedPrefixPct: Math.round(line.repeatedPrefixPct),
      batchablePct: Math.round(line.batchablePct),
      inferredFields: Array.from(inferredSet),
    };
  });

  return {
    lines: normalizedLines,
    notes: result.data.notes,
  };
}
