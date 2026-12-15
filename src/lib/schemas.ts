import { z } from "zod";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag",
  "agentic",
]);

export const qualityRequirementSchema = z.enum([
  "frontier",
  "good_enough",
  "cheapest",
]);

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1, "Line label is required").max(80),
  provider: providerIdSchema,
  modelId: z.string().min(1, "Model is required").max(64),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(500_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchablePct: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;

export const workloadInputArraySchema = z.array(workloadLineSchema).min(1).max(12);

/**
 * Schema specifically for LLM plain-English intake JSON output.
 * Restricts bounds tightly and records which fields were inferred vs stated.
 */
export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  provider: providerIdSchema,
  modelId: z.string().min(1).max(64),
  requestsPerMonth: z.number().finite().min(1).max(500_000_000),
  avgInputTokens: z.number().finite().min(10).max(500_000),
  avgOutputTokens: z.number().finite().min(1).max(100_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualityRequirementSchema,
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

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(8),
  notes: z.string().max(300).optional(),
});

export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;

export const leadCaptureSchema = z.object({
  reportId: z.string().min(8).max(64),
  email: z.string().trim().email("Please enter a valid work or personal email"),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  monthlySpendBand: z
    .enum([
      "",
      "<₹10k",
      "₹10k–₹1L",
      "₹1L–₹10L",
      "₹10L–₹50L",
      "₹50L+",
      "<$100",
      "$100–$1k",
      "$1k–$10k",
      "$10k–$50k",
      "$50k+",
    ])
    .optional()
    .default(""),
  alertOnly: z.boolean().optional().default(false),
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;
