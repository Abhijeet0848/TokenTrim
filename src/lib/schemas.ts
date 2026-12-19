import { z } from "zod";

import { workloadLineSchema } from "../types/workload";

export * from "../types/workload";
export {
  intakeLineSchema,
  intakeResponseSchema,
} from "./intakeSchema";
export type {
  IntakeLine,
  IntakeResponse,
} from "./intakeSchema";

export const workloadInputArraySchema = z.array(workloadLineSchema).min(1).max(12);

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
