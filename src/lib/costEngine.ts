import {
  getModelById,
  LlmModel,
  MODELS,
  QUALITY_REQUIRED_RANK,
} from "./models";
import {
  QualityRequirement,
  TaskType,
  workloadLineSchema,
  WorkloadLine,
} from "./schemas";

/** Meterline's assumed committed-capacity discount, applied after all other levers. */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;
/** Assumed share of requests simple enough to route to a smaller qualifying model. */
export const ROUTING_SPLIT = 0.6;
/** Assumed steady-state cache hit rate; remaining requests pay the cache-write rate. */
export const CACHE_HIT_SHARE = 0.95;

/** Savings produced by each sequential optimization step, in USD per month. */
export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
  /** Previous saved reports used this key for committed-capacity savings. */
  meterline?: number;
}

/** Human-readable task capability tier for one model and workload task. */
export type QualityTier = "frontier" | "mid" | "economy";

/** A qualifying model option ordered by its monthly list-price cost. */
export interface Top3Option {
  model: LlmModel;
  monthlyCost: number;
  qualityTier: QualityTier;
  tradeoff: string;
}

/** Legacy view fields retained for saved-report and UI compatibility. */
export interface ModelOptionComparison {
  model: LlmModel;
  monthlyStandardCost: number;
  monthlyWithLeversCost: number;
  savingsVsCurrent: number;
  meetsQualityRequirement: boolean;
  tradeoffNote: string;
}

/** Deterministic optimization result for a single workload line. */
export interface LineCostResult {
  line: WorkloadLine;
  currentModel: LlmModel;
  recommendedModel: LlmModel;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  leverBreakdown: LeverBreakdown;
  top3Options: Top3Option[];
  reason: string;
  /** Compatibility aliases used by existing report UI and stored snapshots. */
  activeModel: LlmModel;
  routingTargetModel: LlmModel | null;
  routingSplitPct: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  optimisedMonthlyCost: number;
  meterlineSavings: number;
  optimisedWithMeterlineCost: number;
  totalSelfServeSavings: number;
  recommendationSummary: string;
  reasonSentence: string;
  topOptions: ModelOptionComparison[];
}

/** Workload-wide totals and the aggregate contribution of each lever. */
export interface CostReportSummary {
  lines: LineCostResult[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  leverBreakdown: LeverBreakdown;
  tierClassification: "high_savings" | "already_efficient" | "moderate";
  orderExplanation: string[];
  /** Compatibility aliases used by the existing results and report pages. */
  currentMonthlySpend: number;
  optimisedMonthlySpend: number;
  optimisedWithMeterlineSpend: number;
  monthlySelfServeSavings: number;
  monthlyTotalWithMeterlineSavings: number;
  annualSelfServeSavings: number;
  annualTotalWithMeterlineSavings: number;
  savingsPct: number;
}

interface DiscountedCost {
  baseCost: number;
  cachingSavings: number;
  batchSavings: number;
  remainingCost: number;
}

/** Round non-negative currency totals to cents. */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round((value + Number.EPSILON) * 100) / 100);
}

/** Calculate list-price monthly spend using per-million-token model rates. */
export function computeStandardMonthlyCost(
  model: LlmModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const requests = nonNegative(requestsPerMonth);
  const inputTokens = requests * nonNegative(avgInputTokens);
  const outputTokens = requests * nonNegative(avgOutputTokens);
  return (
    (inputTokens / 1_000_000) * nonNegative(model.inputPer1M) +
    (outputTokens / 1_000_000) * nonNegative(model.outputPer1M)
  );
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function clampShare(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

function getQualifyingModels(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): LlmModel[] {
  const minimumRank = QUALITY_REQUIRED_RANK[qualityRequirement];
  return MODELS.filter(
    (model) =>
      model.pricingStatus !== "retired" &&
      model.taskCapabilities[taskType] >= minimumRank
  );
}

function qualityTierForRank(rank: number): QualityTier {
  if (rank >= 3) return "frontier";
  if (rank >= 2) return "mid";
  return "economy";
}

function computeCachingSavings(
  model: LlmModel,
  requests: number,
  avgInputTokens: number,
  repeatedPrefixShare: number
): number {
  const prefixShare = clampShare(repeatedPrefixShare);
  const prefixTokensPerRequest = nonNegative(avgInputTokens) * prefixShare;
  const readRate = model.cachedInputPer1M;
  const writeRate = model.cacheWritePer1M;
  if (
    prefixTokensPerRequest <= 0 ||
    prefixTokensPerRequest < model.minCacheTokens ||
    readRate === null ||
    writeRate === null
  ) {
    return 0;
  }

  const prefixTokens = nonNegative(requests) * prefixTokensPerRequest;
  const listCost = (prefixTokens / 1_000_000) * nonNegative(model.inputPer1M);
  const effectiveCacheRate =
    CACHE_HIT_SHARE * nonNegative(readRate) +
    (1 - CACHE_HIT_SHARE) * nonNegative(writeRate);
  const cachedCost =
    (prefixTokens / 1_000_000) * effectiveCacheRate;
  return Math.min(listCost, Math.max(0, listCost - cachedCost));
}

function applyCachingAndBatch(
  model: LlmModel,
  line: WorkloadLine,
  requests: number
): DiscountedCost {
  const baseCost = computeStandardMonthlyCost(
    model,
    requests,
    line.avgInputTokens,
    line.avgOutputTokens
  );
  const cachingSavings = Math.min(
    baseCost,
    computeCachingSavings(
      model,
      requests,
      line.avgInputTokens,
      line.repeatedPrefixShare
    )
  );
  const afterCaching = Math.max(0, baseCost - cachingSavings);
  const batchableCost = afterCaching * clampShare(line.batchableShare);
  const batchSavings = Math.min(
    afterCaching,
    batchableCost * clampShare(model.batchDiscount)
  );
  return {
    baseCost,
    cachingSavings,
    batchSavings,
    remainingCost: Math.max(0, afterCaching - batchSavings),
  };
}
function findSmallestQualifyingModel(
  provider: LlmModel["provider"],
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): LlmModel | null {
  const minimumRank = QUALITY_REQUIRED_RANK[qualityRequirement];
  const tierOrder = { small: 0, mid: 1, flagship: 2 } as const;
  const candidates = MODELS.filter(
    (model) =>
      model.provider === provider &&
      model.pricingStatus !== "retired" &&
      model.taskCapabilities[taskType] >= minimumRank
  ).sort(
    (a, b) =>
      tierOrder[a.tierClass] - tierOrder[b.tierClass] ||
      a.inputPer1M + a.outputPer1M - (b.inputPer1M + b.outputPer1M)
  );
  return candidates[0] ?? null;
}

/**
 * Calculate a single line using a fixed order: downgrade, cache, batch,
 * route, then assumed committed capacity. Each discount applies only to the
 * cost remaining after the prior step.
 */
export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const parsedLine = workloadLineSchema.safeParse(line);
  if (!parsedLine.success) {
    throw new Error(
      `Invalid workload line: ${parsedLine.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`
    );
  }
  const validLine = parsedLine.data;
  const currentModel = getModelById(validLine.modelId);
  if (!currentModel || currentModel.provider !== validLine.provider) {
    throw new Error(
      `Unknown model "${validLine.modelId}" for provider "${validLine.provider}".`
    );
  }

  const currentMonthlyCost = computeStandardMonthlyCost(
    currentModel,
    validLine.requestsPerMonth,
    validLine.avgInputTokens,
    validLine.avgOutputTokens
  );

  const qualifyingModels = getQualifyingModels(
    validLine.taskType,
    validLine.qualityRequirement
  );
  if (qualifyingModels.length === 0) {
    throw new Error(
      `No catalog model meets the "${validLine.qualityRequirement}" requirement for ${validLine.taskType}.`
    );
  }
  const sortedQualifyingModels = qualifyingModels
    .map((model) => ({
      model,
      cost: computeStandardMonthlyCost(
        model,
        validLine.requestsPerMonth,
        validLine.avgInputTokens,
        validLine.avgOutputTokens
      ),
    }))
    .sort((a, b) => a.cost - b.cost || a.model.id.localeCompare(b.model.id));
  const recommendedModel = sortedQualifyingModels[0].model;
  const recommendedListCost = sortedQualifyingModels[0].cost;

  // Step 1: the lowest list-price model meeting the requested quality bar.
  const downgradeSavings = Math.max(
    0,
    currentMonthlyCost - recommendedListCost
  );

  // Step 2 and 3: discounts apply sequentially to the selected model's costs.
  const postDowngrade = applyCachingAndBatch(
    recommendedModel,
    validLine,
    validLine.requestsPerMonth
  );

  // Step 4: compare the routed 60% slice after the same cache and batch rules.
  const routingTargetModel = findSmallestQualifyingModel(
    recommendedModel.provider,
    validLine.taskType,
    validLine.qualityRequirement
  );
  const routedRequests = validLine.requestsPerMonth * ROUTING_SPLIT;
  const recommendedRoutedCost =
    postDowngrade.remainingCost * ROUTING_SPLIT;
  const targetRoutedCost = routingTargetModel
    ? applyCachingAndBatch(routingTargetModel, validLine, routedRequests)
        .remainingCost
    : recommendedRoutedCost;
  const routingSavings =
    routingTargetModel &&
    routingTargetModel.id !== recommendedModel.id
      ? Math.min(
          recommendedRoutedCost,
          Math.max(0, recommendedRoutedCost - targetRoutedCost)
        )
      : 0;
  const afterRouting = Math.max(
    0,
    postDowngrade.remainingCost - routingSavings
  );

  // Step 5: an assumed Meterline discount, not a provider list-price fact.
  const committedCapacitySavings =
    afterRouting * METERLINE_COMMITTED_DISCOUNT;
  const optimizedMonthlyCost = Math.max(
    0,
    afterRouting - committedCapacitySavings
  );
  const monthlySavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost
  );
  const roundedCurrent = roundCurrency(currentMonthlyCost);
  const roundedOptimized = roundCurrency(optimizedMonthlyCost);
  const roundedSavings = roundCurrency(monthlySavings);

  const top3Options: Top3Option[] = sortedQualifyingModels
    .slice(0, 3)
    .map(({ model, cost }) => ({
      model,
      monthlyCost: roundCurrency(cost),
      qualityTier: qualityTierForRank(
        model.taskCapabilities[validLine.taskType]
      ),
      tradeoff: model.tradeoffNote,
    }));

  const leverBreakdown: LeverBreakdown = {
    downgrade: roundCurrency(downgradeSavings),
    caching: roundCurrency(postDowngrade.cachingSavings),
    batch: roundCurrency(postDowngrade.batchSavings),
    routing: roundCurrency(routingSavings),
    committedCapacity: roundCurrency(committedCapacitySavings),
  };
  const reason = buildReason(
    currentModel,
    recommendedModel,
    validLine,
    leverBreakdown,
    routingTargetModel
  );
  const recommendationSummary = recommendedModel.id === currentModel.id
    ? "Keep the current model"
    : `Switch to ${recommendedModel.name}`;
  const selfServeCost = Math.max(0, afterRouting);
  const totalSelfServeSavings = Math.max(
    0,
    currentMonthlyCost - selfServeCost
  );
  const topOptions: ModelOptionComparison[] = top3Options.map((option) => ({
    model: option.model,
    monthlyStandardCost: option.monthlyCost,
    monthlyWithLeversCost: option.monthlyCost,
    savingsVsCurrent: Math.max(
      0,
      roundCurrency(currentMonthlyCost - option.monthlyCost)
    ),
    meetsQualityRequirement: true,
    tradeoffNote: option.tradeoff,
  }));
  const roundedSelfServeCost = roundCurrency(selfServeCost);
  const roundedMeterlineSavings = roundCurrency(committedCapacitySavings);

  return {
    line: validLine,
    currentModel,
    recommendedModel,
    currentMonthlyCost: roundedCurrent,
    optimizedMonthlyCost: roundedOptimized,
    monthlySavings: roundedSavings,
    annualSavings: roundCurrency(roundedSavings * 12),
    leverBreakdown,
    top3Options,
    reason,
    activeModel: recommendedModel,
    routingTargetModel:
      routingSavings > 0 ? routingTargetModel : null,
    routingSplitPct: routingSavings > 0 ? ROUTING_SPLIT * 100 : 0,
    downgradeSavings: leverBreakdown.downgrade,
    cachingSavings: leverBreakdown.caching,
    batchSavings: leverBreakdown.batch,
    routingSavings: leverBreakdown.routing,
    optimisedMonthlyCost: roundedSelfServeCost,
    meterlineSavings: roundedMeterlineSavings,
    optimisedWithMeterlineCost: roundedOptimized,
    totalSelfServeSavings: roundCurrency(totalSelfServeSavings),
    recommendationSummary,
    reasonSentence: reason,
    topOptions,
  };
}

function buildReason(
  currentModel: LlmModel,
  recommendedModel: LlmModel,
  line: WorkloadLine,
  levers: LeverBreakdown,
  routingTargetModel: LlmModel | null
): string {
  const parts: string[] = [];
  if (currentModel.id === recommendedModel.id) {
    parts.push(`${currentModel.name} is already the least-cost model meeting your quality requirement`);
  } else {
    parts.push(`${recommendedModel.name} is the least-cost model meeting your quality requirement`);
  }
  if (levers.caching > 0) parts.push("repeated-prefix caching reduces input spend");
  if (levers.batch > 0) parts.push("batch pricing reduces eligible remaining spend");
  if (levers.routing > 0 && routingTargetModel) {
    parts.push(`routing 60% of easy requests to ${routingTargetModel.name} lowers cost further`);
  }
  if (levers.committedCapacity > 0) {
    parts.push("the assumed 20% Meterline capacity discount applies last");
  }
  return `${parts.join("; ")} for ${line.taskType}.`;
}

/** Calculate all workload lines and aggregate savings and lever totals. */
export function calculateWorkloadReport(
  lines: WorkloadLine[]
): CostReportSummary {
  if (lines.length === 0) {
    throw new Error("At least one workload line is required.");
  }
  const lineResults = lines.map(calculateLineCost);
  const sum = (pick: (line: LineCostResult) => number) =>
    roundCurrency(lineResults.reduce((total, result) => total + pick(result), 0));
  const currentMonthlyCost = sum((line) => line.currentMonthlyCost);
  const optimizedMonthlyCost = sum((line) => line.optimizedMonthlyCost);
  const monthlySavings = sum((line) => line.monthlySavings);
  const annualSavings = roundCurrency(monthlySavings * 12);
  const monthlySelfServeSavings = sum((line) => line.totalSelfServeSavings);
  const optimisedMonthlySpend = sum((line) => line.optimisedMonthlyCost);
  const committedCapacity = sum(
    (line) => line.leverBreakdown.committedCapacity
  );
  const leverBreakdown: LeverBreakdown = {
    downgrade: sum((line) => line.leverBreakdown.downgrade),
    caching: sum((line) => line.leverBreakdown.caching),
    batch: sum((line) => line.leverBreakdown.batch),
    routing: sum((line) => line.leverBreakdown.routing),
    committedCapacity,
  };
  const tierClassification =
    monthlySavings > 1000
      ? "high_savings"
      : monthlySavings < 50
        ? "already_efficient"
        : "moderate";
  const savingsPct =
    currentMonthlyCost > 0
      ? Math.round((monthlySavings / currentMonthlyCost) * 1000) / 10
      : 0;

  return {
    lines: lineResults,
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings,
    leverBreakdown,
    tierClassification,
    orderExplanation: [
      "1. Model downgrade: select the lowest list-price model across providers that meets the task quality threshold.",
      `2. Prompt caching: discount only the repeated input prefix on the selected model, using a documented 95% cache-hit assumption and that model's cache rates.`,
      "3. Batch: discount only the batchable share of the remaining post-cache cost.",
      "4. Routing: test a 60% easy-request split to the selected provider's smallest model that still meets the quality threshold; apply only its incremental savings.",
      "5. Meterline committed capacity: apply an assumed 20% discount to the residual cost.",
    ],
    currentMonthlySpend: currentMonthlyCost,
    optimisedMonthlySpend,
    optimisedWithMeterlineSpend: optimizedMonthlyCost,
    monthlySelfServeSavings,
    monthlyTotalWithMeterlineSavings: monthlySavings,
    annualSelfServeSavings: roundCurrency(monthlySelfServeSavings * 12),
    annualTotalWithMeterlineSavings: annualSavings,
    savingsPct,
  };
}
