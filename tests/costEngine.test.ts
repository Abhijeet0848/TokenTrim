import { describe, expect, it } from "vitest";
import {
  calculateLineCost,
  calculateWorkloadReport,
  computeStandardMonthlyCost,
} from "../src/lib/costEngine";
import { MODELS, QUALITY_REQUIRED_RANK } from "../src/data/models";
import type { WorkloadLine } from "../src/types/workload";

const createLine = (overrides: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "vitest-line",
  label: "Support chatbot",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  ...overrides,
});

describe("deterministic cost engine", () => {
  it("calculates baseline monthly cost from per-token catalog prices", () => {
    const result = calculateLineCost(createLine());

    // 40k * 2.5k input tokens at $8/M + 40k * 400 output tokens at $40/M.
    expect(result.currentMonthlyCost).toBe(1_440);
  });

  it("recommends the cheapest catalog model that meets the task quality bar", () => {
    const line = createLine({
      qualityRequirement: "must stay frontier",
      repeatedPrefixShare: 0,
    });
    const result = calculateLineCost(line);
    const minimumRank = QUALITY_REQUIRED_RANK[line.qualityRequirement];
    const cheapestQualifyingModel = MODELS.filter(
      (model) => model.taskCapabilities[line.taskType] >= minimumRank
    )
      .map((model) => ({
        model,
        cost: computeStandardMonthlyCost(
          model,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens
        ),
      }))
      .sort((a, b) => a.cost - b.cost || a.model.id.localeCompare(b.model.id))[0]
      .model;

    expect(result.recommendedModel.id).toBe(cheapestQualifyingModel.id);
    expect(
      result.recommendedModel.taskCapabilities[line.taskType]
    ).toBeGreaterThanOrEqual(minimumRank);
  });

  it("applies caching and batch sequentially without double-counting savings", () => {
    const savedRates = MODELS.map(({ inputPer1M, outputPer1M }) => ({
      inputPer1M,
      outputPer1M,
    }));
    try {
      for (const model of MODELS) {
        model.inputPer1M = 100;
        model.outputPer1M = 100;
      }
      const selectedCatalogModel = MODELS.find(
        (model) => model.id === "gpt-6.3-astra"
      );
      if (!selectedCatalogModel) throw new Error("Expected catalog model missing");
      selectedCatalogModel.inputPer1M = 1;
      selectedCatalogModel.outputPer1M = 2;

      const line = createLine({
        provider: "anthropic",
        modelId: "claude-opus-5.5",
        qualityRequirement: "must stay frontier",
        repeatedPrefixShare: 0.8,
        batchableShare: 0.5,
      });
      const result = calculateLineCost(line);
      const selectedModel = result.recommendedModel;
      const selectedBaseCost = computeStandardMonthlyCost(
        selectedModel,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens
      );
      const prefixTokens =
        line.requestsPerMonth * line.avgInputTokens * line.repeatedPrefixShare;
      const cacheSavings =
        (prefixTokens / 1_000_000) *
        (selectedModel.inputPer1M -
          (0.95 * (selectedModel.cachedInputPer1M ?? selectedModel.inputPer1M) +
            0.05 * (selectedModel.cacheWritePer1M ?? selectedModel.inputPer1M)));
      const expectedBatchSavings =
        (selectedBaseCost - Math.max(0, cacheSavings)) *
        line.batchableShare *
        selectedModel.batchDiscount;
      const totalLeverSavings = Object.values(result.leverBreakdown).reduce(
        (sum, saving) => sum + saving,
        0
      );

      expect(selectedModel.id).toBe("gpt-6.3-astra");
      expect(result.leverBreakdown.caching).toBeGreaterThan(0);
      expect(result.leverBreakdown.batch).toBeCloseTo(expectedBatchSavings, 2);
      expect(totalLeverSavings + result.optimizedMonthlyCost).toBeCloseTo(
        result.currentMonthlyCost,
        1
      );
      expect(result.monthlySavings).toBeLessThanOrEqual(
        result.currentMonthlyCost
      );
      expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    } finally {
      MODELS.forEach((model, index) => {
        model.inputPer1M = savedRates[index].inputPer1M;
        model.outputPer1M = savedRates[index].outputPer1M;
      });
    }
  });

  it("applies the assumed 20% committed-capacity discount to the residual cost", () => {
    const result = calculateLineCost(
      createLine({ repeatedPrefixShare: 0, batchableShare: 0 })
    );
    const expectedDiscount =
      Math.round(result.optimisedMonthlyCost * 0.2 * 100) / 100;

    expect(result.leverBreakdown.committedCapacity).toBeCloseTo(
      expectedDiscount,
      2
    );
    expect(result.optimizedMonthlyCost).toBeCloseTo(
      result.optimisedMonthlyCost - result.leverBreakdown.committedCapacity,
      2
    );
  });

  it("marks sub-$50 workloads already efficient without inventing savings", () => {
    const line = createLine({
      requestsPerMonth: 1,
      avgInputTokens: 10,
      avgOutputTokens: 1,
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });
    const report = calculateWorkloadReport([line]);

    expect(report.monthlySavings).toBeLessThan(50);
    expect(report.tierClassification).toBe("already_efficient");
    expect(report.monthlySavings).toBe(
      report.currentMonthlyCost - report.optimizedMonthlyCost
    );
    expect(report.monthlySavings).toBeLessThanOrEqual(
      report.currentMonthlyCost
    );
  });

  it("marks workloads with over $1,000 monthly savings as high savings", () => {
    const report = calculateWorkloadReport([
      createLine({ requestsPerMonth: 120_000 }),
    ]);

    expect(report.monthlySavings).toBeGreaterThan(1_000);
    expect(report.tierClassification).toBe("high_savings");
  });
});
