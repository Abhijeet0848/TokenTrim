/**
 * Local-development abuse limits. Production limits use atomic Supabase RPCs
 * so serverless instances share the same per-IP windows and daily budget.
 */

import {
  consumeDistributedRateLimit,
  reserveDistributedIntakeBudget,
} from "./storage";

export { MAX_INTAKE_INPUT_CHARS } from "./intake-constants";
export const DEFAULT_DAILY_BUDGET_USD = 5.0;
export const INTAKE_BUDGET_RESERVATION_USD = 0.005;

interface RateEntry {
  timestamps: number[];
}

interface DailySpendState {
  utcDate: string;
  spentUsd: number;
  callCount: number;
}

const rateBuckets = new Map<string, RateEntry>();

let spendState: DailySpendState = {
  utcDate: new Date().toISOString().slice(0, 10),
  spentUsd: 0,
  callCount: 0,
};

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function resetIfNewDay(): void {
  const today = getTodayUtc();
  if (spendState.utcDate !== today) {
    spendState = { utcDate: today, spentUsd: 0, callCount: 0 };
  }
}

export function getDailyBudgetLimitUsd(): number {
  const raw = Number(process.env.INTAKE_DAILY_BUDGET_USD ?? DEFAULT_DAILY_BUDGET_USD);
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_DAILY_BUDGET_USD;
  return Math.min(raw, DEFAULT_DAILY_BUDGET_USD); // Hard ceiling of $5/day
}

export function checkRateLimit(
  namespace: string,
  ip: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const key = `${namespace}:${ip}`;
  const entry = rateBuckets.get(key) ?? { timestamps: [] };
  const valid = entry.timestamps.filter((t) => now - t < windowMs);

  if (valid.length >= maxRequests) {
    const oldest = valid[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, { timestamps: valid });
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  valid.push(now);
  rateBuckets.set(key, { timestamps: valid });
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxRequests - valid.length),
  };
}

export async function enforceRateLimit(
  namespace: string,
  ip: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number; remaining: number }> {
  if (process.env.NODE_ENV === "production") {
    return consumeDistributedRateLimit(namespace, ip, maxRequests, windowMs);
  }
  return checkRateLimit(namespace, ip, maxRequests, windowMs);
}

export function canSpendOnIntake(estimatedWorstCaseUsd = 0.005): {
  allowed: boolean;
  spentUsd: number;
  limitUsd: number;
} {
  resetIfNewDay();
  const limitUsd = getDailyBudgetLimitUsd();
  return {
    allowed: spendState.spentUsd + estimatedWorstCaseUsd <= limitUsd,
    spentUsd: spendState.spentUsd,
    limitUsd,
  };
}

export async function reserveIntakeBudget(
  reservationUsd = INTAKE_BUDGET_RESERVATION_USD
): Promise<{
  allowed: boolean;
  reservedUsd: number;
  limitUsd: number;
}> {
  if (!Number.isFinite(reservationUsd) || reservationUsd <= 0) {
    throw new RangeError("Intake budget reservation must be a positive finite amount.");
  }

  const reservationMicros = Math.ceil(reservationUsd * 1_000_000);
  const normalizedReservationUsd = reservationMicros / 1_000_000;
  const limitUsd = getDailyBudgetLimitUsd();
  if (process.env.NODE_ENV === "production") {
    const reservation = await reserveDistributedIntakeBudget(
      normalizedReservationUsd,
      limitUsd
    );
    return { ...reservation, limitUsd };
  }

  resetIfNewDay();
  const spentMicros = Math.round(spendState.spentUsd * 1_000_000);
  const limitMicros = Math.floor(limitUsd * 1_000_000);
  const allowed = spentMicros + reservationMicros <= limitMicros;
  if (allowed) {
    spendState.spentUsd = (spentMicros + reservationMicros) / 1_000_000;
    spendState.callCount += 1;
  }
  return { allowed, reservedUsd: normalizedReservationUsd, limitUsd };
}

function firstForwardedIp(value: string | null): string | null {
  if (!value) return null;
  const ip = value.split(",")[0]?.trim();
  return ip || null;
}

export function getClientIp(headers: Headers): string {
  // On Vercel, x-forwarded-for can be spoofed by the client. x-vercel-forwarded-for
  // is overwritten by the platform, and x-real-ip is the client address Vercel saw.
  return (
    firstForwardedIp(headers.get("x-vercel-forwarded-for")) ||
    headers.get("x-real-ip")?.trim() ||
    firstForwardedIp(headers.get("x-forwarded-for")) ||
    "127.0.0.1"
  );
}

// Test helper
export function __resetAbuseStateForTests(): void {
  rateBuckets.clear();
  spendState = {
    utcDate: getTodayUtc(),
    spentUsd: 0,
    callCount: 0,
  };
}
