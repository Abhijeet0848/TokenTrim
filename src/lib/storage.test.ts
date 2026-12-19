import assert from "node:assert/strict";
import { it } from "node:test";
import { calculateWorkloadReport } from "./cost-engine";
import { enforceRateLimit, reserveIntakeBudget } from "./abuse-protection";
import { WorkloadLine } from "./schemas";
import { generateReportId, savePublicReport } from "./storage";

const line: WorkloadLine = {
  id: "storage-test",
  label: "Storage test workload",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 1000,
  avgInputTokens: 100,
  avgOutputTokens: 20,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0,
  batchableShare: 0,
};

it("generates unique, URL-safe 128-bit public report IDs", () => {
  const ids = Array.from({ length: 10 }, generateReportId);
  assert.ok(ids.every((id) => /^[A-Za-z0-9_-]{22}$/.test(id)));
  assert.equal(new Set(ids).size, ids.length);
});

it("requires Supabase in production for persistence and shared abuse limits", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousSupabaseUrl = process.env.SUPABASE_URL;
  const previousServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  Reflect.set(process.env, "NODE_ENV", "production");
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    await assert.rejects(
      savePublicReport([line], calculateWorkloadReport([line])),
      /SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured/
    );
    await assert.rejects(
      enforceRateLimit("intake", "192.0.2.1", 12, 15 * 60 * 1000),
      /SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured/
    );
    await assert.rejects(
      reserveIntakeBudget(),
      /SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be configured/
    );
  } finally {
    if (previousNodeEnv === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Reflect.set(process.env, "NODE_ENV", previousNodeEnv);
    if (previousSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousSupabaseUrl;
    if (previousServiceRoleKey === undefined) {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    } else {
      process.env.SUPABASE_SERVICE_ROLE_KEY = previousServiceRoleKey;
    }
  }
});
