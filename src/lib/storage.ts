import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { CostReportSummary } from "./costEngine";
import { LeadCaptureInput, WorkloadLine } from "./schemas";

export interface StoredPublicReport {
  id: string;
  createdAt: string;
  workloadLines: WorkloadLine[];
  summary: CostReportSummary;
}

export interface StoredLead extends LeadCaptureInput {
  id: string;
  createdAt: string;
  estimatedMonthlySavings: number;
  estimatedAnnualSavings: number;
}

interface LocalDbShape {
  reports: Record<string, StoredPublicReport>;
  leads: StoredLead[];
}

const LOCAL_DB_DIR = path.join(process.cwd(), ".tokentrim-data");
const LOCAL_DB_PATH = path.join(LOCAL_DB_DIR, "store.json");

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/rest\/v1\/?$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url && !key && process.env.NODE_ENV !== "production") return null;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured outside local development."
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function readLocalDb(): Promise<LocalDbShape> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    return JSON.parse(raw) as LocalDbShape;
  } catch {
    return { reports: {}, leads: [] };
  }
}

async function writeLocalDb(db: LocalDbShape): Promise<void> {
  await fs.mkdir(LOCAL_DB_DIR, { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export function generateReportId(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export async function savePublicReport(
  workloadLines: WorkloadLine[],
  summary: CostReportSummary
): Promise<StoredPublicReport> {
  const report: StoredPublicReport = {
    id: generateReportId(),
    createdAt: new Date().toISOString(),
    workloadLines,
    summary,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("reports").insert({
      id: report.id,
      created_at: report.createdAt,
      workload_lines: report.workloadLines,
      summary: report.summary,
    });
    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[TokenTrim] Supabase unavailable (${error.message}); using local report storage.`
        );
      } else {
        throw new Error(`Failed to persist report to Supabase: ${error.message}`);
      }
    } else {
      return report;
    }
  }

  // Local fallback for dev/testing without Supabase credentials
  const db = await readLocalDb();
  db.reports[report.id] = report;
  await writeLocalDb(db);
  return report;
}

export async function consumeDistributedRateLimit(
  namespace: string,
  identity: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number; remaining: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Distributed rate limiting requires configured Supabase credentials.");
  }

  const bucket = crypto
    .createHash("sha256")
    .update(`${namespace}:${identity}`)
    .digest("hex");
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_bucket: bucket,
    p_max_requests: maxRequests,
    p_window_seconds: Math.ceil(windowMs / 1000),
  });

  if (error) {
    throw new Error(`Failed to enforce distributed rate limit: ${error.message}`);
  }

  const result = Array.isArray(data) ? data[0] : null;
  if (
    !result ||
    typeof result.allowed !== "boolean" ||
    typeof result.retry_after_sec !== "number" ||
    typeof result.remaining !== "number"
  ) {
    throw new Error("Supabase returned an invalid distributed rate limit result.");
  }

  return {
    allowed: result.allowed,
    retryAfterSec: result.retry_after_sec,
    remaining: result.remaining,
  };
}

export async function reserveDistributedIntakeBudget(
  reservationUsd: number,
  dailyLimitUsd: number
): Promise<{ allowed: boolean; reservedUsd: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Distributed intake budget requires configured Supabase credentials.");
  }

  const { data, error } = await supabase.rpc("reserve_intake_budget", {
    p_reservation_usd: reservationUsd,
    p_daily_limit_usd: dailyLimitUsd,
  });

  if (error) {
    throw new Error(`Failed to reserve daily intake budget: ${error.message}`);
  }

  const result = Array.isArray(data) ? data[0] : null;
  if (
    !result ||
    typeof result.allowed !== "boolean" ||
    typeof result.reserved_usd !== "number"
  ) {
    throw new Error("Supabase returned an invalid intake budget result.");
  }

  return { allowed: result.allowed, reservedUsd: result.reserved_usd };
}

export async function getPublicReportById(
  id: string
): Promise<StoredPublicReport | null> {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    return null;
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("reports")
      .select("id, created_at, workload_lines, summary")
      .eq("id", id)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id as string,
        createdAt: data.created_at as string,
        workloadLines: data.workload_lines as WorkloadLine[],
        summary: data.summary as CostReportSummary,
      };
    }
    if (process.env.NODE_ENV === "production") return null;
  }

  const db = await readLocalDb();
  return db.reports[id] ?? null;
}

export async function saveLead(params: {
  input: LeadCaptureInput;
  estimatedMonthlySavings: number;
  estimatedAnnualSavings: number;
}): Promise<{ id: string; storageMode: "supabase" | "local" }> {
  const leadId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("leads").insert({
      id: leadId,
      created_at: createdAt,
      report_id: params.input.reportId,
      email: params.input.email,
      company_name: params.input.companyName || null,
      role: params.input.role || null,
      monthly_spend_band: params.input.monthlySpendBand || null,
      alert_only: Boolean(params.input.alertOnly),
      estimated_monthly_savings: params.estimatedMonthlySavings,
      estimated_annual_savings: params.estimatedAnnualSavings,
    });
    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          `[TokenTrim] Supabase unavailable (${error.message}); using local lead storage.`
        );
      } else {
        throw new Error(`Failed to persist lead to Supabase: ${error.message}`);
      }
    } else {
      return { id: leadId, storageMode: "supabase" };
    }
  }

  const db = await readLocalDb();
  db.leads.push({
    ...params.input,
    id: leadId,
    createdAt,
    estimatedMonthlySavings: params.estimatedMonthlySavings,
    estimatedAnnualSavings: params.estimatedAnnualSavings,
  });
  await writeLocalDb(db);
  return { id: leadId, storageMode: "local" };
}
