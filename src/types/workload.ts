import { z } from "zod";

/** Providers supported by the model catalog. */
export const PROVIDER_IDS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "openrouter",
] as const;

/** Workload categories accepted by the calculator and intake API. */
export const TASK_TYPES = [
  "chat",
  "classification/extraction",
  "summarisation",
  "code generation",
  "RAG/Q&A",
  "agentic/multi-step",
] as const;

/** Minimum model quality requested for a workload line. */
export const QUALITY_REQUIREMENTS = [
  "must stay frontier",
  "good enough is fine",
  "cheapest that works",
] as const;

/** A provider identifier from the supported catalog. */
export const providerIdSchema = z.enum(PROVIDER_IDS);
/** A supported workload task type. */
export const taskTypeSchema = z.enum(TASK_TYPES);
/** A supported quality requirement. */
export const qualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);

/** Provider key used by workload lines and model entries. */
export type ProviderId = z.infer<typeof providerIdSchema>;
/** Exact task type labels used throughout the product API. */
export type TaskType = z.infer<typeof taskTypeSchema>;
/** Exact quality requirement labels used throughout the product API. */
export type QualityRequirement = z.infer<typeof qualityRequirementSchema>;

/** Fields that may be estimated by plain-English intake rather than stated. */
export const INFERRED_WORKLOAD_FIELDS = [
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchableShare",
] as const;

/** One independently optimized stream of model API usage. */
export const workloadLineSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1, "Line label is required").max(80),
  provider: providerIdSchema,
  modelId: z.string().trim().min(1, "Model is required").max(100),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(500_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  inferredFields: z.array(z.enum(INFERRED_WORKLOAD_FIELDS)).optional(),
});

/** Workload line submitted by the browser or report API. */
export type WorkloadLine = z.infer<typeof workloadLineSchema>;

/** Validated workload with at least one and at most twelve lines. */
export const workloadInputArraySchema = z.array(workloadLineSchema).min(1).max(12);
/** Workload input accepted by the calculator and reports API. */
export type WorkloadInput = z.infer<typeof workloadInputArraySchema>;
