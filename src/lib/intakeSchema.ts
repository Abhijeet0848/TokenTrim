import { z } from "zod";
import {
  INFERRED_WORKLOAD_FIELDS,
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "../types/workload";

/** Strict schema for one LLM-inferred workload line. */
export const intakeLineSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    provider: providerIdSchema,
    modelId: z.string().trim().min(1).max(64),
    requestsPerMonth: z.number().finite().min(1).max(500_000_000),
    avgInputTokens: z.number().finite().min(10).max(500_000),
    avgOutputTokens: z.number().finite().min(1).max(100_000),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixShare: z.number().finite().min(0).max(1),
    batchableShare: z.number().finite().min(0).max(1),
    inferredFields: z.array(z.enum(INFERRED_WORKLOAD_FIELDS)),
  })
  .strict();

/** Strict schema for structured intake JSON returned by the model. */
export const intakeResponseSchema = z
  .object({
    lines: z.array(intakeLineSchema).min(1).max(8),
    notes: z.string().max(300).optional(),
  })
  .strict();

export type IntakeLine = z.infer<typeof intakeLineSchema>;
export type IntakeResponse = z.infer<typeof intakeResponseSchema>;
