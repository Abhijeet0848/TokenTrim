import assert from "node:assert/strict";
import { it } from "node:test";
import { calculateWorkloadReport } from "./cost-engine";
import { enforceRateLimit, getClientIp, reserveIntakeBudget } from "./abuse-protection";
import { WorkloadLine } from "./schemas";
import { savePublicReport } from "./storage";

const line: WorkloadLine = {
  id: "storage-test",
  label: "Storage test workload",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 1000,
  avgInputTokens: 100,
  avgOutputTokens: 20,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 0,
  batchablePct: 0,
};

it("prefers Vercel's unspoofable client IP over x-forwarded-for", () => {
  const headers = new Headers({
    "x-forwarded-for": "203.0.113.8, 10.0.0.1",
    "x-real-ip": "198.51.100.20",
    "x-vercel-forwarded-for": "192.0.2.10, 76.76.21.21",
  });
  assert.equal(getClientIp(headers), "192.0.2.10");
  assert.equal(
    getClientIp(new Headers({ "x-real-ip": "198.51.100.20", "x-forwarded-for": "203.0.113.8" })),
    "198.51.100.20"
  );
  assert.equal(
    getClientIp(new Headers({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" })),
    "203.0.113.8"
  );
  assert.equal(getClientIp(new Headers()), "127.0.0.1");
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
