export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together";

export type ModelTierClass = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "codegen"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/**
 * Capability rank per task type:
 * 3 = Frontier-grade (meets "must stay frontier")
 * 2 = Production mid-tier (meets "good enough is fine")
 * 1 = Economy / high-volume (meets "cheapest that works")
 * 0 = Not recommended for this task type
 */
export type CapabilityRank = 0 | 1 | 2 | 3;

export interface LlmModel {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  tierClass: ModelTierClass;
  inputPer1M: number; // USD per 1M input tokens
  outputPer1M: number; // USD per 1M output tokens
  cachedInputPer1M: number | null; // null if provider doesn't offer serverless cached discount
  cacheWritePer1M: number | null; // null if no extra write surcharge
  minCacheTokens: number; // minimum prefix tokens to trigger caching
  batchDiscount: number; // 0 to 0.5 (e.g. 0.5 = 50% off)
  batchNote: string;
  contextWindow: number;
  taskCapabilities: Record<TaskType, CapabilityRank>;
  tradeoffNote: string;
  pricingUrl: string;
  benchmarkSummary: string;
}

export const PROVIDERS: Array<{ id: ProviderId; name: string }> = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google (Gemini)" },
  { id: "mistral", name: "Mistral AI" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "together", name: "Together AI (Open-Weight)" },
];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support Assistant",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  codegen: "Code Generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const QUALITY_REQUIRED_RANK: Record<QualityRequirement, CapabilityRank> = {
  frontier: 3,
  good_enough: 2,
  cheapest: 1,
};

export const MODELS: LlmModel[] = [
  // ======================== OpenAI ========================
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.3 Astra",
    tierClass: "flagship",
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cachedInputPer1M: 0.4,
    cacheWritePer1M: 10.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via OpenAI Batch API (24h window)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      classification: 3,
      summarisation: 3,
      codegen: 3,
      rag: 3,
      agentic: 3,
    },
    tradeoffNote: "Highest reasoning ceiling; overkill and costly for routine tasks.",
    pricingUrl: "https://openai.com/api/pricing/",
    benchmarkSummary: "Artificial Analysis Intelligence Index leader (~64 at max effort); top SWE-bench & GPQA.",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.2 Sol",
    tierClass: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via OpenAI Batch API (24h window)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      classification: 3,
      summarisation: 3,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "4x cheaper than Astra with strong balanced reasoning and coding.",
    pricingUrl: "https://openai.com/api/pricing/",
    benchmarkSummary: "Balanced production tier; handles structured extraction and multi-turn chat reliably.",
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
    batchNote: "50% off via OpenAI Batch API (24h window)",
    contextWindow: 400_000,
    taskCapabilities: {
      chat: 1,
      classification: 2,
      summarisation: 2,
      codegen: 1,
      rag: 1,
      agentic: 1,
    },
    tradeoffNote: "80x cheaper than Astra; lower ceiling on complex multi-file coding.",
    pricingUrl: "https://openai.com/api/pricing/",
    benchmarkSummary: "High-volume economy tier; strong on classification, tagging, and short summaries.",
  },

  // ======================== Anthropic ========================
  {
    id: "claude-opus-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Opus 5.5",
    tierClass: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.2,
    cacheWritePer1M: 5.0,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Anthropic Batch API (24h window)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      classification: 3,
      summarisation: 3,
      codegen: 3,
      rag: 3,
      agentic: 3,
    },
    tradeoffNote: "Half the price of GPT-6.3 Astra while retaining frontier agentic coding.",
    pricingUrl: "https://platform.claude.com/docs",
    benchmarkSummary: "Artificial Analysis ~58–59; flagship SWE-bench & long-horizon agentic coding.",
  },
  {
    id: "claude-sonnet-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 5.5",
    tierClass: "mid",
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.1,
    cacheWritePer1M: 2.5,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Anthropic Batch API (24h window)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      classification: 3,
      summarisation: 3,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "Fast mid-tier workhorse; less depth than Opus on subtle multi-step planning.",
    pricingUrl: "https://platform.claude.com/docs",
    benchmarkSummary: "Strong code & RAG reliability at 50% of Opus 5.5 pricing.",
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
    batchNote: "50% off via Anthropic Batch API (24h window)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 1,
      classification: 2,
      summarisation: 2,
      codegen: 1,
      rag: 1,
      agentic: 1,
    },
    tradeoffNote: "Sub-second speed and ultra-low cost; needs clear schemas for complex reasoning.",
    pricingUrl: "https://platform.claude.com/docs",
    benchmarkSummary: "Optimized for classification, routing, and high-volume extraction (<=100K prompt tier).",
  },

  // ======================== Google (Gemini) ========================
  {
    id: "gemini-4-carbon",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 4 Carbon",
    tierClass: "flagship",
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cachedInputPer1M: 0.2,
    cacheWritePer1M: null,
    minCacheTokens: 4096,
    batchDiscount: 0.5,
    batchNote: "50% off via Gemini Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      classification: 3,
      summarisation: 3,
      codegen: 3,
      rag: 3,
      agentic: 3,
    },
    tradeoffNote: "Frontier multimodal reasoning; implicit caching requires >=4,096 prefix tokens.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    benchmarkSummary: "Top-tier Gemini 4 flagship across GPQA, multimodal MMMU-Pro, and 1M RAG.",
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
      classification: 3,
      summarisation: 3,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "25% cheaper than GPT-6.2 Sol and Sonnet 5.5; 4,096-token floor for implicit caching.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    benchmarkSummary: "High-efficiency mid-tier Gemini 4 for RAG, summarization, and coding.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    providerName: "Google (Gemini)",
    name: "Gemini 3.5 Flash-Lite",
    tierClass: "small",
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cachedInputPer1M: 0.03,
    cacheWritePer1M: null,
    minCacheTokens: 1024,
    batchDiscount: 0.5,
    batchNote: "50% off via Gemini Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 1,
      classification: 2,
      summarisation: 2,
      codegen: 1,
      rag: 1,
      agentic: 1,
    },
    tradeoffNote: "Supports explicit caching and 1M context at low cost; higher output price than Luna.",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    benchmarkSummary: "Economy Gemini tier built for high-throughput extraction and lightweight chat.",
  },

  // ======================== Mistral AI ========================
  {
    id: "mistral-large-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Large 4",
    tierClass: "flagship",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cachedInputPer1M: 0.07,
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      classification: 3,
      summarisation: 3,
      codegen: 2,
      rag: 3,
      agentic: 2,
    },
    tradeoffNote: "Strong multilingual/enterprise value; trails Astra & Opus on hardest agentic coding.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing/",
    benchmarkSummary: "Artificial Analysis Intelligence Index ~26–38; top Cyber Index & 160+ languages.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Small 4",
    tierClass: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: 0.015,
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 256_000,
    taskCapabilities: {
      chat: 2,
      classification: 2,
      summarisation: 2,
      codegen: 1,
      rag: 2,
      agentic: 1,
    },
    tradeoffNote: "Very fast time-to-first-token (~0.78s); weaker than Sol/Sonnet on deep codegen.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing/",
    benchmarkSummary: "Artificial Analysis fastest task completion in small-reasoning bracket.",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Ministral 3 3B",
    tierClass: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cachedInputPer1M: 0.01,
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0.5,
    batchNote: "50% off via Mistral Batch API",
    contextWindow: 256_000,
    taskCapabilities: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      codegen: 0,
      rag: 1,
      agentic: 0,
    },
    tradeoffNote: "Ultra-cheap flat output rate ($0.10/1M); not suitable for codegen or agentic tool chains.",
    pricingUrl: "https://docs.mistral.ai/platform/pricing/",
    benchmarkSummary: "Artificial Analysis lowest latency edge tier (~1.4s first answer token).",
  },

  // ======================== DeepSeek ========================
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek-V4-Pro",
    tierClass: "flagship",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.044,
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0.5,
    batchNote: "50% off via DeepSeek Off-Peak scheduling (16h/day + weekends)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 3,
      classification: 3,
      summarisation: 3,
      codegen: 3,
      rag: 3,
      agentic: 3,
    },
    tradeoffNote: "Frontier reasoning at ~6x lower list cost than Astra; text-only, data hosted in PRC.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    benchmarkSummary: "DeepSeek V4 flagship reasoning tier; peak list rate used as conservative baseline.",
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
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0,
    batchNote: "Flat rate (no off-peak or batch tier on legacy R1)",
    contextWindow: 128_000,
    taskCapabilities: {
      chat: 2,
      classification: 2,
      summarisation: 2,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "Legacy reasoning model; DeepSeek-V4.1-Flash is cheaper and stronger on tool use.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    benchmarkSummary: "Proven chain-of-thought reasoning baseline.",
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
    cacheWritePer1M: null,
    minCacheTokens: 64,
    batchDiscount: 0.5,
    batchNote: "50% off via DeepSeek Off-Peak scheduling (16h/day + weekends)",
    contextWindow: 1_000_000,
    taskCapabilities: {
      chat: 2,
      classification: 2,
      summarisation: 2,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "Outstanding price-performance for agentic/code; check PRC data residency policy.",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    benchmarkSummary: "Terminal Bench 4.1 (~61.1), OSWorld V2.1 (~83.3), THU-ResearchMath (~65.7).",
  },

  // ======================== Together AI (Open-Weight Llama) ========================
  {
    id: "llama-3.3-70b-turbo",
    provider: "together",
    providerName: "Together AI (Open-Weight)",
    name: "Llama 3.3 70B Turbo",
    tierClass: "flagship",
    inputPer1M: 0.88,
    outputPer1M: 0.88,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Together Batch API (24h window)",
    contextWindow: 128_000,
    taskCapabilities: {
      chat: 2,
      classification: 3,
      summarisation: 3,
      codegen: 2,
      rag: 2,
      agentic: 2,
    },
    tradeoffNote: "Open-weight privacy & flat $0.88 output; lacks serverless prompt cache discount.",
    pricingUrl: "https://docs.together.ai/docs/pricing",
    benchmarkSummary: "MMLU 86.0% (0-shot CoT); matches 405B-class general instruction following.",
  },
  {
    id: "llama-3.1-8b-turbo",
    provider: "together",
    providerName: "Together AI (Open-Weight)",
    name: "Llama 3.1 8B Turbo",
    tierClass: "mid",
    inputPer1M: 0.18,
    outputPer1M: 0.18,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Together Batch API (24h window)",
    contextWindow: 128_000,
    taskCapabilities: {
      chat: 1,
      classification: 2,
      summarisation: 1,
      codegen: 1,
      rag: 1,
      agentic: 0,
    },
    tradeoffNote: "Low flat pricing; limited accuracy on complex coding or multi-step agents.",
    pricingUrl: "https://docs.together.ai/docs/pricing",
    benchmarkSummary: "MMLU 69.4% (5-shot) / 73.0% (CoT); reliable mid-volume classifier.",
  },
  {
    id: "llama-3.2-3b-turbo",
    provider: "together",
    providerName: "Together AI (Open-Weight)",
    name: "Llama 3.2 3B Turbo",
    tierClass: "small",
    inputPer1M: 0.06,
    outputPer1M: 0.06,
    cachedInputPer1M: null,
    cacheWritePer1M: null,
    minCacheTokens: 0,
    batchDiscount: 0.5,
    batchNote: "50% off via Together Batch API (24h window)",
    contextWindow: 128_000,
    taskCapabilities: {
      chat: 1,
      classification: 1,
      summarisation: 1,
      codegen: 0,
      rag: 1,
      agentic: 0,
    },
    tradeoffNote: "Cheapest open-weight serverless option ($0.06/1M); strictly for simple extraction/routing.",
    pricingUrl: "https://docs.together.ai/docs/pricing",
    benchmarkSummary: "MMLU ~54.5%–62.1%; built for ultra-cheap tagging and simple lookups.",
  },
];

export function getModelById(id: string): LlmModel | undefined {
  return MODELS.find((m) => m.id === id);
}

export function getModelsByProvider(provider: ProviderId): LlmModel[] {
  return MODELS.filter((m) => m.provider === provider);
}

export function getCheapestSmallModelForProvider(
  provider: ProviderId,
  taskType: TaskType
): LlmModel | undefined {
  const sameProviderCandidates = MODELS.filter(
    (m) => m.provider === provider && m.taskCapabilities[taskType] >= 1
  ).sort((a, b) => a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M));

  if (sameProviderCandidates.length > 0) {
    return sameProviderCandidates[0];
  }
  // Fallback across catalog if the provider's smallest model is rank 0 for this task
  return MODELS.filter((m) => m.taskCapabilities[taskType] >= 1).sort(
    (a, b) => a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M)
  )[0];
}
