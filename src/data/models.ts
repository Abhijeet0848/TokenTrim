import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "../types/workload";

/** Review status for the linked price card. */
export type PricingStatus = "verified" | "needs-verification" | "retired";
/** Broad size class used to label model options in the interface. */
export type ModelTierClass = "flagship" | "mid" | "small";
/** Capability score: 0 excluded, 1 economy, 2 capable, 3 frontier. */
export type CapabilityRank = 0 | 1 | 2 | 3;

/** A model rate card and task-specific suitability metadata. */
export interface LlmModel {
  /** Stable catalog identifier used in saved workloads. */
  id: string;
  /** Provider key shared with workload inputs. */
  provider: ProviderId;
  /** Human-readable provider name. */
  providerName: string;
  /** Display name shown in the model selector. */
  name: string;
  /** Relative size class for the provider's model family. */
  tierClass: ModelTierClass;
  /** Standard input price in USD per million tokens. */
  inputPer1M: number;
  /** Standard output price in USD per million tokens. */
  outputPer1M: number;
  /** Cached input price in USD per million tokens, or null when unsupported. */
  cachedInputPer1M: number | null;
  /** Cache-write price in USD per million tokens, or null when not separately priced. */
  cacheWritePer1M: number | null;
  /** Minimum repeated-prefix token count for cache eligibility. */
  minCacheTokens: number;
  /** Fractional discount for eligible batch or off-peak traffic. */
  batchDiscount: number;
  /** Human-readable conditions for the batch or off-peak discount. */
  batchNote: string;
  /** Maximum context window in tokens. */
  contextWindow: number;
  /** Task-specific capability score used for deterministic filtering. */
  taskCapabilities: Record<TaskType, CapabilityRank>;
  /** Short, user-facing trade-off for this model. */
  tradeoffNote: string;
  /** Official provider pricing page to verify the rates against. */
  pricingUrl: string;
  /** Indicates whether this rate card is current, verified, or retired. */
  pricingStatus: PricingStatus;
  /** Date the linked provider price and availability were checked. */
  pricingCheckedDate: string;
  /** Public benchmark or provider documentation used as a placement reference. */
  benchmarkSummary: string;
}

/** Provider labels for form controls and report copy. */
export const PROVIDERS: ReadonlyArray<{ id: ProviderId; name: string }> = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google (Gemini)" },
  { id: "mistral", name: "Mistral AI" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "openrouter", name: "OpenRouter (Llama hosted)" },
];

/** Labels keyed by the exact task-type values accepted by the API. */
export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  "classification/extraction": "Classification / Extraction",
  summarisation: "Summarisation",
  "code generation": "Code Generation",
  "RAG/Q&A": "RAG / Q&A",
  "agentic/multi-step": "Agentic / Multi-step",
};

/** Labels keyed by the exact quality-requirement values accepted by the API. */
export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  "must stay frontier": "Must stay frontier",
  "good enough is fine": "Good enough is fine",
  "cheapest that works": "Cheapest that works",
};

/** Capability score required to meet each user-selected quality threshold. */
export const QUALITY_REQUIRED_RANK: Record<QualityRequirement, CapabilityRank> = {
  "must stay frontier": 3,
  "good enough is fine": 2,
  "cheapest that works": 1,
};

/**
 * Prices were checked against the linked official provider pages on
 * 2026-12-20. Retired entries remain only for saved-report compatibility and
 * are excluded from new model choices and recommendations.
 */
export const MODELS: LlmModel[] = [
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.3 Astra",
    tierClass: "flagship",
    inputPer1M: 8,
    outputPer1M: 40,
    cachedInputPer1M: 0.4,
    cacheWritePer1M: 10,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via OpenAI Batch API (24-hour turnaround)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 3,
      "RAG/Q&A": 3,
      "agentic/multi-step": 3,
    },
    tradeoffNote: "Frontier reasoning ceiling; costly for routine requests.",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.2 Sol",
    tierClass: "mid",
    inputPer1M: 2,
    outputPer1M: 10,
    cachedInputPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via OpenAI Batch API (24-hour turnaround)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Balanced production tier; less capable on complex reasoning.",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6 Luna",
    tierClass: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    cacheWritePer1M: 0.125,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via OpenAI Batch API (24-hour turnaround)",
    contextWindow: 400_000,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 1,
      "RAG/Q&A": 1,
      "agentic/multi-step": 1,
    },
    tradeoffNote: "Economical for high-volume tasks; lower reasoning ceiling.",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "claude-opus-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Opus 5.5",
    tierClass: "flagship",
    inputPer1M: 4,
    outputPer1M: 20,
    cachedInputPer1M: 0.2,
    cacheWritePer1M: 5,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Anthropic Message Batches",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 3,
      "RAG/Q&A": 3,
      "agentic/multi-step": 3,
    },
    tradeoffNote: "Strong reasoning and coding; premium output pricing.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "claude-sonnet-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 5.5",
    tierClass: "mid",
    inputPer1M: 2,
    outputPer1M: 10,
    cachedInputPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Anthropic Message Batches",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Balanced speed and capability for everyday production use.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "claude-haiku-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Haiku 5.5",
    tierClass: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    cacheWritePer1M: 0.125,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Anthropic Message Batches",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 1,
      "RAG/Q&A": 1,
      "agentic/multi-step": 1,
    },
    tradeoffNote: "Low-cost, fast model; needs simple prompts for consistent results.",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 4 Carbon",
    tierClass: "flagship",
    inputPer1M: 4,
    outputPer1M: 20,
    cachedInputPer1M: 0.2,
    cacheWritePer1M: null,
    minCacheTokens: 4096,
    batchDiscount: 0.5,
    batchNote: "50% off via Gemini Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 3,
      "RAG/Q&A": 3,
      "agentic/multi-step": 3,
    },
    tradeoffNote: "Long-context, multimodal frontier model at premium rates.",
    pricingUrl: "https://aistudio.google.com/docs/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 4 Hydrogen",
    tierClass: "mid",
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cachedInputPer1M: 0.075,
    cacheWritePer1M: null,
    minCacheTokens: 4096,
    batchDiscount: 0.5,
    batchNote: "50% off via Gemini Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Lower-cost long-context option; confirm cache eligibility by model.",
    pricingUrl: "https://aistudio.google.com/docs/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 3.1 Flash-Lite",
    tierClass: "small",
    inputPer1M: 0.25,
    outputPer1M: 1.5,
    cachedInputPer1M: 0.025,
    cacheWritePer1M: null,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Gemini Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 1,
      "RAG/Q&A": 1,
      "agentic/multi-step": 1,
    },
    tradeoffNote: "Economy tier for extraction and straightforward chat.",
    pricingUrl: "https://aistudio.google.com/docs/models/gemini-3.1-flash-lite",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "mistral-large-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Large 4",
    tierClass: "flagship",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cachedInputPer1M: 0.07,
    cacheWritePer1M: 0.7,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 2,
      "RAG/Q&A": 3,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Strong multilingual value; validate complex coding workloads.",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Small 4",
    tierClass: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 256_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 1,
      "RAG/Q&A": 2,
      "agentic/multi-step": 1,
    },
    tradeoffNote: "Cost-efficient for common tasks; less headroom on coding agents.",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Ministral 3 3B",
    tierClass: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 256_000,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 1,
      summarisation: 1,
      "code generation": 0,
      "RAG/Q&A": 1,
      "agentic/multi-step": 0,
    },
    tradeoffNote: "Very low cost for simple tasks; not recommended for code or agents.",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4-Pro",
    tierClass: "flagship",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.044,
    cacheWritePer1M: 1.32,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% modeled off-peak discount; not a batch endpoint",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 3,
      "RAG/Q&A": 3,
      "agentic/multi-step": 3,
    },
    tradeoffNote: "Strong price-performance; review data-residency requirements.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "deepseek-r1",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-R1",
    tierClass: "mid",
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cachedInputPer1M: 0.14,
    cacheWritePer1M: 0.55,
    minCacheTokens: 0,
    batchDiscount: 0,
    batchNote: "No batch or off-peak discount modeled",
    contextWindow: 128_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Legacy reasoning model; DeepSeek retired this API alias on 2026-07-24.",
    pricingUrl: "https://api-docs.deepseek.com/news/news250120/",
    pricingStatus: "retired",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4.1-Flash",
    tierClass: "small",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cachedInputPer1M: 0.006,
    cacheWritePer1M: 0.3,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% modeled off-peak discount; not a batch endpoint",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 2,
      summarisation: 2,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Low-cost capable model; review data-residency requirements.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "meta-llama/llama-4-maverick",
    provider: "openrouter",
    providerName: "OpenRouter / Parasail",
    name: "Llama 4 Maverick",
    tierClass: "flagship",
    inputPer1M: 0.35,
    outputPer1M: 1,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0,
    batchNote: "No batch discount modeled",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      "classification/extraction": 3,
      summarisation: 3,
      "code generation": 2,
      "RAG/Q&A": 2,
      "agentic/multi-step": 2,
    },
    tradeoffNote: "Large multimodal model; OpenRouter routes to the named host and rates may vary by host.",
    pricingUrl: "https://openrouter.ai/meta-llama/llama-4-maverick",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    provider: "openrouter",
    providerName: "OpenRouter / DeepInfra",
    name: "Llama 3.3 70B Instruct",
    tierClass: "mid",
    inputPer1M: 0.1,
    outputPer1M: 0.32,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0,
    batchNote: "No batch discount modeled",
    contextWindow: 131_072,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 2,
      summarisation: 1,
      "code generation": 1,
      "RAG/Q&A": 1,
      "agentic/multi-step": 0,
    },
    tradeoffNote: "Mid-sized hosted open-weight model; less headroom than Llama 4 Maverick.",
    pricingUrl: "https://openrouter.ai/meta-llama/llama-3.3-70b-instruct",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
  {
    id: "meta-llama/llama-3.1-8b-instruct",
    provider: "openrouter",
    providerName: "OpenRouter / DeepInfra",
    name: "Llama 3.1 8B Instruct",
    tierClass: "small",
    inputPer1M: 0.02,
    outputPer1M: 0.04,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0,
    batchNote: "No batch discount modeled",
    contextWindow: 131_072,
    taskCapabilities: {
      chat: 1,
      "classification/extraction": 1,
      summarisation: 1,
      "code generation": 0,
      "RAG/Q&A": 1,
      "agentic/multi-step": 0,
    },
    tradeoffNote: "Low-cost model for simple tasks; limited capability on complex reasoning.",
    pricingUrl: "https://openrouter.ai/meta-llama/llama-3.1-8b-instruct",
    pricingStatus: "verified",
    pricingCheckedDate: "2026-12-20",
    benchmarkSummary: "Verify current benchmark placement before production use.",
  },
];

/** Find a model by its stable catalog ID. */
export function getModelById(id: string): LlmModel | undefined {
  return MODELS.find((model) => model.id === id);
}

/** Return all catalog entries for a provider. */
export function getModelsByProvider(provider: ProviderId): LlmModel[] {
  return MODELS.filter(
    (model) => model.provider === provider && model.pricingStatus !== "retired"
  );
}

/** Find the least expensive capable model for a provider and task. */
export function getCheapestSmallModelForProvider(
  provider: ProviderId,
  taskType: TaskType
): LlmModel | undefined {
  const candidates = MODELS.filter(
    (model) =>
      model.provider === provider &&
      model.pricingStatus !== "retired" &&
      model.taskCapabilities[taskType] >= 1
  ).sort(
    (a, b) =>
      a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M)
  );
  if (candidates.length > 0) return candidates[0];

  return MODELS.filter(
    (model) =>
      model.pricingStatus !== "retired" &&
      model.taskCapabilities[taskType] >= 1
  ).sort(
    (a, b) =>
      a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M)
  )[0];
}
