import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateLineCost,
  calculateWorkloadReport,
  computeStandardMonthlyCost,
  METERLINE_COMMITTED_DISCOUNT,
} from "./costEngine";
import { getModelById } from "./models";
import { formatInr, formatInrExact, USD_TO_INR } from "./currency";
import { WorkloadLine } from "./schemas";
import {
  getModelsByProvider,
  MODELS,
  PROVIDERS,
  QUALITY_REQUIRED_RANK,
} from "../data/models";
import {
  qualityRequirementSchema,
  taskTypeSchema,
  workloadLineSchema,
} from "../types/workload";

const baseSupportBot: WorkloadLine = {
  id: "line-1",
  label: "Customer Support Bot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
};

describe("Cost Engine", () => {
  it("uses the exact supported task and quality labels", () => {
    assert.equal(taskTypeSchema.safeParse("classification/extraction").success, true);
    assert.equal(taskTypeSchema.safeParse("classification").success, false);
    assert.equal(qualityRequirementSchema.safeParse("must stay frontier").success, true);
    assert.equal(qualityRequirementSchema.safeParse("good_enough").success, false);
    assert.equal(
      workloadLineSchema.safeParse({
        ...baseSupportBot,
        taskType: "RAG/Q&A",
        qualityRequirement: "cheapest that works",
      }).success,
      true
    );
  });

  it("accepts fractional shares only within the inclusive zero-to-one range", () => {
    assert.equal(
      workloadLineSchema.safeParse({
        ...baseSupportBot,
        repeatedPrefixShare: 1,
        batchableShare: 0,
      }).success,
      true
    );
    assert.equal(
      workloadLineSchema.safeParse({
        ...baseSupportBot,
        repeatedPrefixShare: 60,
      }).success,
      false
    );
    assert.equal(
      workloadLineSchema.safeParse({
        ...baseSupportBot,
        batchableShare: -0.1,
      }).success,
      false
    );
  });

  it("provides three source-linked catalog tiers per provider and marks retirement", () => {
    assert.equal(PROVIDERS.length, 6);
    for (const provider of PROVIDERS) {
      const models = MODELS.filter((model) => model.provider === provider.id);
      assert.equal(models.length, 3);
      assert.deepEqual(
        new Set(models.map((model) => model.tierClass)),
        new Set(["flagship", "mid", "small"])
      );
      assert.ok(models.every((model) => model.pricingUrl.startsWith("https://")));
      assert.ok(
        models.every(
          (model) =>
            model.pricingStatus === "verified" ||
            model.pricingStatus === "retired"
        )
      );
      assert.ok(models.every((model) => /^\d{4}-\d{2}-\d{2}$/.test(model.pricingCheckedDate)));
    }
  });

  it("excludes retired DeepSeek R1 from new model choices", () => {
    assert.deepEqual(
      getModelsByProvider("deepseek").map((model) => model.id),
      ["deepseek-v4-pro", "deepseek-flash"]
    );
    const report = calculateLineCost({
      ...baseSupportBot,
      provider: "deepseek",
      modelId: "deepseek-flash",
    });
    assert.notEqual(report.recommendedModel.id, "deepseek-r1");
    assert.ok(
      report.top3Options.every((option) => option.model.pricingStatus !== "retired")
    );
  });

  it("computes baseline monthly spend from catalog rates", () => {
    const astra = getModelById("gpt-6.3-astra");
    assert.ok(astra);
    const cost = computeStandardMonthlyCost(astra, 40_000, 2_500, 400);
    assert.ok(Math.abs(cost - 1440) < 0.01);
  });

  it("applies sequential levers without overlap and includes the committed discount", () => {
    const hybridLine: WorkloadLine = {
      ...baseSupportBot,
      batchableShare: 0.4,
    };
    const result = calculateLineCost(hybridLine);
    const breakdown = result.leverBreakdown;
    const reconstructedCurrent =
      breakdown.downgrade +
      breakdown.caching +
      breakdown.batch +
      breakdown.routing +
      breakdown.committedCapacity +
      result.optimizedMonthlyCost;

    assert.ok(Math.abs(reconstructedCurrent - result.currentMonthlyCost) < 0.05);
    assert.ok(result.monthlySavings <= result.currentMonthlyCost);
    assert.equal(result.annualSavings, result.monthlySavings * 12);
    assert.ok(result.optimizedMonthlyCost >= 0);
    assert.ok(Object.values(breakdown).every((savings) => savings >= 0));
  });

  it("caches eligible prefixes before discounting the remaining batchable cost", () => {
    const line: WorkloadLine = {
      ...baseSupportBot,
      taskType: "code generation",
      qualityRequirement: "must stay frontier",
      batchableShare: 1,
    };
    const result = calculateLineCost(line);
    assert.ok(result.cachingSavings > 0);
    assert.ok(result.batchSavings > 0);
    const reconstructedCurrent = Object.values(result.leverBreakdown).reduce(
      (total, savings) => total + savings,
      result.optimizedMonthlyCost
    );
    assert.ok(Math.abs(reconstructedCurrent - result.currentMonthlyCost) < 0.05);
  });

  it("does not apply caching when explicit cache-write pricing is unavailable", () => {
    const shortPrefixLine: WorkloadLine = {
      ...baseSupportBot,
      provider: "google",
      modelId: "gemini-4-hydrogen",
      avgInputTokens: 2_000,
      avgOutputTokens: 200_000,
      taskType: "code generation",
      repeatedPrefixShare: 0.2,
    };
    const result = calculateLineCost(shortPrefixLine);
    assert.equal(result.recommendedModel.cacheWritePer1M, null);
    assert.equal(result.cachingSavings, 0);
    assert.ok(result.recommendedModel.taskCapabilities["code generation"] >= 2);
  });

  it("returns the three cheapest qualifying options in ascending order", () => {
    const result = calculateLineCost(baseSupportBot);
    assert.equal(result.top3Options.length, 3);
    assert.deepEqual(
      result.top3Options.map((option) => option.monthlyCost),
      [...result.top3Options.map((option) => option.monthlyCost)].sort((a, b) => a - b)
    );
    assert.ok(result.top3Options.every((option) =>
      option.model.taskCapabilities[result.line.taskType] >=
        QUALITY_REQUIRED_RANK[result.line.qualityRequirement]
    ));
  });

  it("is deterministic and prevents negative savings or costs", () => {
    const expensiveRequest: WorkloadLine = {
      ...baseSupportBot,
      requestsPerMonth: 1,
      repeatedPrefixShare: 1,
      batchableShare: 1,
    };
    const first = calculateLineCost(expensiveRequest);
    const second = calculateLineCost(expensiveRequest);
    assert.deepEqual(first, second);
    assert.ok(first.optimizedMonthlyCost >= 0);
    assert.ok(first.monthlySavings >= 0);
    assert.ok(Object.values(first.leverBreakdown).every((savings) => savings >= 0));
  });

  it("aggregates line savings and reports the committed-capacity lever", () => {
    const report = calculateWorkloadReport([baseSupportBot, { ...baseSupportBot, id: "line-2" }]);
    assert.equal(report.lines.length, 2);
    assert.equal(
      report.monthlySavings,
      report.lines.reduce((total, line) => total + line.monthlySavings, 0)
    );
    const expectedCommitted =
      report.optimisedMonthlySpend * METERLINE_COMMITTED_DISCOUNT;
    assert.ok(
      Math.abs(report.leverBreakdown.committedCapacity - expectedCommitted) < 0.05
    );
  });

  it("classifies savings with strict high and low thresholds", () => {
    const leanWorkload: WorkloadLine = {
      ...baseSupportBot,
      provider: "openrouter",
      modelId: "meta-llama/llama-3.1-8b-instruct",
      requestsPerMonth: 10_000,
      avgInputTokens: 300,
      avgOutputTokens: 20,
      taskType: "classification/extraction",
      qualityRequirement: "cheapest that works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };
    const lowSavings = calculateWorkloadReport([leanWorkload]);
    assert.ok(lowSavings.monthlySavings < 50);
    assert.equal(lowSavings.tierClassification, "already_efficient");

    const highSavings = calculateWorkloadReport([
      { ...baseSupportBot, requestsPerMonth: 120_000 },
    ]);
    assert.ok(highSavings.monthlySavings > 1_000);
    assert.equal(highSavings.tierClassification, "high_savings");
  });

  it("formats USD cost totals into Indian Rupees", () => {
    assert.equal(USD_TO_INR, 92);
    assert.equal(formatInr(1440), "₹1,32,480");
    assert.equal(formatInrExact(0.1), "₹9.20");
  });
});
