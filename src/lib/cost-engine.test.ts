import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateLineCost,
  calculateWorkloadReport,
  computeStandardMonthlyCost,
  METERLINE_COMMITTED_DISCOUNT,
} from "./cost-engine";
import { getModelById } from "./models";
import { formatInr, formatInrExact, USD_TO_INR } from "./currency";
import { WorkloadLine } from "./schemas";

const baseSupportBot: WorkloadLine = {
  id: "line-1",
  label: "Customer Support Bot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 60, // 1,500 tokens >= 1,024 min
  batchablePct: 0,
};

describe("Cost Engine", () => {
  it("computes exact baseline monthly spend from published per-1M rates", () => {
    const astra = getModelById("gpt-6.3-astra");
    assert.ok(astra);
    // 40k * 2500 = 100M input -> 100 * $8 = $800
    // 40k * 400 = 16M output -> 16 * $40 = $640
    // Total = $1,440.00
    const cost = computeStandardMonthlyCost(astra, 40_000, 2_500, 400);
    assert.ok(Math.abs(cost - 1440) < 0.01);
  });

  it("never double-counts levers: sum of lever savings + optimised spend equals current spend", () => {
    const hybridLine: WorkloadLine = {
      ...baseSupportBot,
      batchablePct: 40, // 40% batch, 60% real-time with caching + downgrade + routing
    };

    const result = calculateLineCost(hybridLine);
    const reconstructedCurrent =
      result.downgradeSavings +
      result.cachingSavings +
      result.batchSavings +
      result.routingSavings +
      result.optimisedMonthlyCost;

    assert.ok(
      Math.abs(reconstructedCurrent - result.currentMonthlyCost) < 0.05,
      `Expected ${reconstructedCurrent} to equal ${result.currentMonthlyCost}`
    );
    assert.ok(result.totalSelfServeSavings <= result.currentMonthlyCost);
    assert.ok(result.optimisedMonthlyCost >= 0);
  });

  it("applies caching ONLY to non-batch traffic so 100% batch yields $0 caching savings", () => {
    const fullBatchLine: WorkloadLine = {
      id: "line-batch",
      label: "Nightly Ticket Tagging",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixPct: 75,
      batchablePct: 100,
    };

    const result = calculateLineCost(fullBatchLine);
    assert.ok(result.batchSavings > 0);
    assert.equal(result.cachingSavings, 0);
    // Cheapest tier already moves 100% of traffic, so routing adds $0
    assert.equal(result.routingSavings, 0);
  });

  it("respects provider minimum cache token floors (no caching savings below floor)", () => {
    const shortPrefixLine: WorkloadLine = {
      id: "line-short",
      label: "Short Prompt Codegen",
      provider: "google",
      modelId: "gemini-4-hydrogen",
      requestsPerMonth: 10_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 200,
      taskType: "codegen",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 20, // 400 tokens < 4,096 Gemini 4 implicit floor
      batchablePct: 0,
    };

    const result = calculateLineCost(shortPrefixLine);
    if (result.activeModel.minCacheTokens > 400) {
      assert.equal(result.cachingSavings, 0);
    }
    assert.ok(result.activeModel.taskCapabilities.codegen >= 2);
  });

  it("applies Meterline 20% discount strictly on top of already-optimised spend", () => {
    const report = calculateWorkloadReport([baseSupportBot]);
    const expectedMeterline = report.optimisedMonthlySpend * METERLINE_COMMITTED_DISCOUNT;
    assert.ok(Math.abs(report.leverBreakdown.meterline - expectedMeterline) < 0.05);
    assert.ok(
      Math.abs(
        report.optimisedWithMeterlineSpend -
          (report.optimisedMonthlySpend - report.leverBreakdown.meterline)
      ) < 0.05
    );
  });

  it("classifies low-savings setups honestly as already_efficient (< $50/mo savings)", () => {
    const leanWorkload: WorkloadLine = {
      id: "line-lean",
      label: "Tiny Webhook Classifier",
      provider: "together",
      modelId: "llama-3.2-3b-turbo",
      requestsPerMonth: 10_000,
      avgInputTokens: 300,
      avgOutputTokens: 20,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixPct: 0,
      batchablePct: 0,
    };

    const report = calculateWorkloadReport([leanWorkload]);
    assert.ok(report.monthlySelfServeSavings < 50);
    assert.equal(report.tierClassification, "already_efficient");
  });

  it("classifies >$1,000/mo savings workloads as high_savings to surface Meterline", () => {
    const report = calculateWorkloadReport([
      {
        ...baseSupportBot,
        requestsPerMonth: 120_000,
      },
    ]);
    assert.ok(report.monthlyTotalWithMeterlineSavings > 1000);
    assert.equal(report.tierClassification, "high_savings");
  });

  it("formats USD cost totals into Indian Rupees (en-IN lakh/crore grouping)", () => {
    assert.equal(USD_TO_INR, 92);
    // $1,440 * 92 = ₹1,32,480
    assert.equal(formatInr(1440), "₹1,32,480");
    assert.equal(formatInrExact(0.1), "₹9.20");
  });
});
