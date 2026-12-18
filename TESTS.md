# Automated Tests

TokenTrim uses Node's built-in `node:test` runner compiled via `tsconfig.tests.json` (14 total automated tests: 8 on the deterministic cost engine & INR formatting, 5 on LLM intake validation and abuse protection, and 1 production configuration guard).

## How to Run

```bash
npm run test
```

*(Compiles `src/lib/**/*.ts` into `.test-dist/` and executes the compiled cost-engine, intake, and storage test files.)*

## Test Inventory

### 1. Cost Engine (`src/lib/cost-engine.test.ts` — 8 tests)

1. **`computes exact baseline monthly spend from published per-1M rates`**
   - Verifies `computeStandardMonthlyCost` on `GPT-6.3 Astra` ($8.00 in / $40.00 out per 1M) for 40k requests × 2,500 input / 400 output tokens equals `$1,440.00`.
2. **`never double-counts levers: sum of lever savings + optimised spend equals current spend`**
   - Proves conservation of dollars on a mixed workload (40% batchable, 60% real-time with repeated prefix + downgrade + routing): `downgradeSavings + cachingSavings + batchSavings + routingSavings + optimisedMonthlyCost === currentMonthlyCost`, and total savings never exceed baseline spend.
3. **`applies caching ONLY to non-batch traffic so 100% batch yields $0 caching savings`**
   - Confirms that a 100% batchable workload (`batchablePct: 100`) receives batch savings and `$0` caching savings (disjoint slice guarantee), and `cheapest` tier incurs `$0` extra routing savings.
4. **`respects provider minimum cache token floors (no caching savings below floor)`**
   - Verifies that when `avgInputTokens * repeatedPrefixPct` is below the active model's `minCacheTokens` (e.g., 400 tokens vs. Gemini 4's 4,096-token implicit cache floor), `cachingSavings` is `$0`.
5. **`applies Meterline 20% discount strictly on top of already-optimised spend`**
   - Confirms Meterline's 20% committed-capacity savings is calculated on `optimisedMonthlySpend` rather than inflated baseline retail spend.
6. **`classifies low-savings setups honestly as already_efficient (< $50/mo savings)`**
   - Tests a lean `Llama 3.2 3B Turbo` classification workload and verifies `monthlySelfServeSavings < 50` triggers the `"already_efficient"` classification (no invented savings).
7. **`classifies >$1,000/mo savings workloads as high_savings to surface Meterline`**
   - Verifies high-volume inefficient workloads classify as `"high_savings"` to trigger the Meterline CTA.
8. **`formats USD cost totals into Indian Rupees (en-IN lakh/crore grouping)`**
   - Confirms `USD_TO_INR` (`92`), `formatInr(1440)` → `"₹1,32,480"`, and `formatInrExact(0.1)` → `"₹9.20"`.

### 2. LLM Intake Validation & Abuse Protection (`src/lib/intake.test.ts` — 5 tests)

9. **`parses valid structured JSON (even wrapped in markdown fences) and preserves inferredFields`**
   - Tests `validateAndNormalizeIntakeJson` against fenced JSON output and verifies `inferredFields` are preserved for UI review.
10. **`rejects malformed JSON or out-of-range schema values`**
   - Verifies non-JSON strings and negative token/request numbers throw validation errors so `/api/intake` cleanly falls back to the manual form.
11. **`snaps hallucinated model IDs to the provider default and marks modelId as inferred`**
    - Confirms unknown model IDs (e.g., `claude-imaginary-9000`) snap to a valid catalog model (`claude-sonnet-5.5`) and add `"modelId"` to `inferredFields`.
12. **`enforces IP rate limits and the reserved $5/day LLM budget`**
    - Tests `checkRateLimit` sliding-window blocking and verifies per-call reservations stop at the `$5.00/day` ceiling.
13. **`reserves the per-call maximum before consuming the daily budget`**
    - Verifies each model attempt reserves `$0.005` before an upstream call.

### 3. Production Configuration (`src/lib/storage.test.ts` — 1 test)

14. **`requires Supabase in production for persistence and shared abuse limits`**
    - Verifies report writes, distributed rate limits, and daily intake reservations all fail closed when production Supabase credentials are missing.
