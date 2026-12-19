import { INTAKE_BUDGET_RESERVATION_USD } from "./abuse-protection";

export * from "./abuse-protection";

const CHARS_PER_ESTIMATED_TOKEN = 4;
const TOKEN_ESTIMATE_SAFETY_MARGIN = 1.25;
const ESTIMATED_INPUT_USD_PER_MILLION_TOKENS = 5;
const ESTIMATED_OUTPUT_USD_PER_MILLION_TOKENS = 25;

/**
 * Conservatively reserves estimated input and maximum output token spend.
 * The price constants are guard estimates, not provider list-price claims.
 */
export function estimateIntakeReservationUsd(
  description: string,
  systemPrompt: string,
  maxOutputTokens: number
): number {
  if (!Number.isSafeInteger(maxOutputTokens) || maxOutputTokens < 1) {
    throw new RangeError("maxOutputTokens must be a positive safe integer.");
  }

  const estimatedInputTokens = Math.ceil(
    ((description.length + systemPrompt.length) / CHARS_PER_ESTIMATED_TOKEN) *
      TOKEN_ESTIMATE_SAFETY_MARGIN
  );
  const estimatedCost =
    (estimatedInputTokens / 1_000_000) *
      ESTIMATED_INPUT_USD_PER_MILLION_TOKENS +
    (maxOutputTokens / 1_000_000) * ESTIMATED_OUTPUT_USD_PER_MILLION_TOKENS;
  const reservation = Math.max(INTAKE_BUDGET_RESERVATION_USD, estimatedCost);

  return Math.ceil(reservation * 1_000_000) / 1_000_000;
}
