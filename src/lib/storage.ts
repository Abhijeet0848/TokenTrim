import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { CostReportSummary } from "./cost-engine";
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
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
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
  return crypto.randomBytes(6).toString("base64url");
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
      throw new Error(`Failed to persist report to Supabase: ${error.message}`);
    }
    return report;
  }

  // Local fallback for dev/testing without Supabase credentials
  const db = await readLocalDb();
  db.reports[report.id] = report;
  await writeLocalDb(db);
  return report;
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

    if (error || !data) return null;
    return {
      id: data.id as string,
      createdAt: data.created_at as string,
      workloadLines: data.workload_lines as WorkloadLine[],
      summary: data.summary as CostReportSummary,
    };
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
      throw new Error(`Failed to persist lead to Supabase: ${error.message}`);
    }
    return { id: leadId, storageMode: "supabase" };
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
