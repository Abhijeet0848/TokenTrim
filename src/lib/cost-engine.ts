import {
  getCheapestSmallModelForProvider,
  getModelById,
  LlmModel,
  MODELS,
  QUALITY_REQUIRED_RANK,
  QualityRequirement,
  TaskType,
} from "./models";
import { WorkloadLine } from "./schemas";

/**
 * Sequential non-double-counting optimization order:
 * 1. Model Downgrade: Switch to the cheapest model meeting the required quality tier.
 *    Must happen first so downstream caching/batch/routing use the new model's rate card.
 * 2. Prompt Caching: Applied ONLY to the real-time (1 - batchableShare) traffic on the active model,
 *    using the model's real cache hit rate (95% hit / 5% write-or-miss steady state) if prefix >= minCacheTokens.
 * 3. Batch Pricing: Applied ONLY to the async batchableShare of traffic using the active model's batch discount.
 *    Because real-time (1 - b) and batch (b) are disjoint traffic slices, Caching & Batch never overlap.
 * 4. Cascading Routing: On remaining post-downgrade/caching/batch spend for non-cheapest tiers,
 *    route a conservative share of easy requests (20% for "frontier", 35% for "good_enough")
 *    to the cheapest verified model for the task. Disabled (0%) when qualityRequirement === "cheapest".
 * 5. Meterline Committed Capacity: Flat 20% off the already-optimised remaining monthly spend.
 */

export const ROUTING_SPLIT_BY_QUALITY: Record<QualityRequirement, number> = {
  frontier: 0.2,
  good_enough: 0.35,
  cheapest: 0,
};

export const METERLINE_COMMITTED_DISCOUNT = 0.2;
const CACHE_HIT_EFFICIENCY = 0.95; // 95% cache hit, 5% cold/TTL refresh in steady-state traffic

export interface ModelOptionComparison {
  model: LlmModel;
  monthlyStandardCost: number;
  monthlyWithLeversCost: number;
  savingsVsCurrent: number;
  meetsQualityRequirement: boolean;
  tradeoffNote: string;
}

export interface LineCostResult {
  line: WorkloadLine;
  currentModel: LlmModel;
  activeModel: LlmModel; // Same as currentModel unless downgraded
  routingTargetModel: LlmModel | null;
  routingSplitPct: number;
  currentMonthlyCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  optimisedMonthlyCost: number; // Before Meterline 20%
  meterlineSavings: number;
  optimisedWithMeterlineCost: number;
  totalSelfServeSavings: number;
  recommendationSummary: string;
  reasonSentence: string;
  topOptions: ModelOptionComparison[];
}

export interface LeverBreakdown {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  meterline: number;
}

export interface CostReportSummary {
  lines: LineCostResult[];
  currentMonthlySpend: number;
  optimisedMonthlySpend: number; // Self-serve optimised
  optimisedWithMeterlineSpend: number;
  monthlySelfServeSavings: number;
  monthlyTotalWithMeterlineSavings: number;
  annualSelfServeSavings: number;
  annualTotalWithMeterlineSavings: number;
  savingsPct: number;
  leverBreakdown: LeverBreakdown;
  tierClassification: "high_savings" | "moderate_savings" | "already_efficient";
  orderExplanation: string[];
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeStandardMonthlyCost(
  model: LlmModel,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * model.inputPer1M + outputM * model.outputPer1M;
}

function getQualifyingModels(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): LlmModel[] {
  const minRank = QUALITY_REQUIRED_RANK[qualityRequirement];
  return MODELS.filter((m) => m.taskCapabilities[taskType] >= minRank);
}

/**
 * Computes effective input rate for the repeated prefix share on a given model.
 */
function computeCachingSavingsForSlice(
  model: LlmModel,
  requestsInSlice: number,
  avgInputTokens: number,
  repeatedPrefixPct: number
): { savings: number; eligible: boolean; prefixTokens: number } {
  const prefixRatio = Math.max(0, Math.min(1, repeatedPrefixPct / 100));
  const prefixTokens = avgInputTokens * prefixRatio;

  if (
    prefixRatio <= 0 ||
    model.cachedInputPer1M === null ||
    prefixTokens < model.minCacheTokens
  ) {
    return { savings: 0, eligible: false, prefixTokens };
  }

  const cachedTokensM = (requestsInSlice * prefixTokens) / 1_000_000;
  const standardSliceInputCost = cachedTokensM * model.inputPer1M;

  const writeRate = model.cacheWritePer1M ?? model.inputPer1M;
  const effectiveCachedRate =
    CACHE_HIT_EFFICIENCY * model.cachedInputPer1M +
    (1 - CACHE_HIT_EFFICIENCY) * writeRate;
  const cachedSliceCost = cachedTokensM * effectiveCachedRate;

  const savings = Math.max(0, standardSliceInputCost - cachedSliceCost);
  return { savings, eligible: true, prefixTokens };
}

export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const currentModel = getModelById(line.modelId) ?? MODELS[0];
  const currentMonthlyCost = computeStandardMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // 1. Model Downgrade (cheapest qualifying model that saves money vs currentModel)
  const qualifying = getQualifyingModels(line.taskType, line.qualityRequirement);
  const sortedQualifying = [...qualifying].sort((a, b) => {
    const costA = computeStandardMonthlyCost(
      a,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const costB = computeStandardMonthlyCost(
      b,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return costA - costB;
  });

  const bestQualifying = sortedQualifying[0] ?? currentModel;
  const bestQualifyingCost = computeStandardMonthlyCost(
    bestQualifying,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  const shouldDowngrade =
    bestQualifying.id !== currentModel.id &&
    bestQualifyingCost < currentMonthlyCost - 0.01;

  const activeModel = shouldDowngrade ? bestQualifying : currentModel;
  const costAfterDowngrade = shouldDowngrade ? bestQualifyingCost : currentMonthlyCost;
  const downgradeSavings = Math.max(0, currentMonthlyCost - costAfterDowngrade);

  // Split traffic cleanly into disjoint real-time (1 - b) and batchable (b) slices
  const batchRatio = Math.max(0, Math.min(1, line.batchablePct / 100));
  const realtimeRatio = 1 - batchRatio;

  // 2. Prompt Caching (applied strictly to real-time slice on activeModel)
  const realtimeRequests = line.requestsPerMonth * realtimeRatio;
  const cacheCalc = computeCachingSavingsForSlice(
    activeModel,
    realtimeRequests,
    line.avgInputTokens,
    line.repeatedPrefixPct
  );
  const cachingSavings = Math.min(
    cacheCalc.savings,
    costAfterDowngrade * realtimeRatio
  );
  const costAfterCaching = Math.max(0, costAfterDowngrade - cachingSavings);

  // 3. Batch Pricing (applied strictly to batchable slice on activeModel)
  const batchSliceStandardCost = costAfterDowngrade * batchRatio;
  const batchSavings = Math.max(
    0,
    batchSliceStandardCost * activeModel.batchDiscount
  );
  const costAfterBatch = Math.max(0, costAfterCaching - batchSavings);

  // 4. Cascading Routing (only if not already on cheapest tier & quality allows routing)
  const routingSplitRatio =
    activeModel.tierClass === "small"
      ? 0
      : ROUTING_SPLIT_BY_QUALITY[line.qualityRequirement];

  const routingTargetModel =
    routingSplitRatio > 0
      ? getCheapestSmallModelForProvider(activeModel.provider, line.taskType) ?? null
      : null;

  let routingSavings = 0;
  let effectiveRoutingSplitPct = 0;

  if (
    routingTargetModel &&
    routingTargetModel.id !== activeModel.id &&
    routingSplitRatio > 0
  ) {
    const activeSmallSliceCost = costAfterBatch * routingSplitRatio;
    const routedRequests = line.requestsPerMonth * routingSplitRatio;
    const targetStandardCost = computeStandardMonthlyCost(
      routingTargetModel,
      routedRequests,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    // Apply batch discount on the routed target slice proportionally if batchable
    const targetEffectiveCost =
      targetStandardCost * (1 - batchRatio * routingTargetModel.batchDiscount);

    if (targetEffectiveCost < activeSmallSliceCost) {
      routingSavings = activeSmallSliceCost - targetEffectiveCost;
      effectiveRoutingSplitPct = Math.round(routingSplitRatio * 100);
    }
  }

  const optimisedMonthlyCost = Math.max(0, costAfterBatch - routingSavings);

  // 5. Meterline Committed Capacity (20% off remaining optimised spend)
  const meterlineSavings = optimisedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const optimisedWithMeterlineCost = Math.max(
    0,
    optimisedMonthlyCost - meterlineSavings
  );
  const totalSelfServeSavings = Math.max(
    0,
    currentMonthlyCost - optimisedMonthlyCost
  );

  // Build comparison of top 3 options (always evaluate levers cleanly on each candidate)
  const topCandidates = sortedQualifying.slice(0, 3);
  if (!topCandidates.some((m) => m.id === currentModel.id) && topCandidates.length < 3) {
    topCandidates.push(currentModel);
  }

  const topOptions: ModelOptionComparison[] = topCandidates.map((candidate) => {
    const stdCost = computeStandardMonthlyCost(
      candidate,
      line.requestsPerMonth,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    const candCache = computeCachingSavingsForSlice(
      candidate,
      line.requestsPerMonth * realtimeRatio,
      line.avgInputTokens,
      line.repeatedPrefixPct
    );
    const candBatch = stdCost * batchRatio * candidate.batchDiscount;
    const withLevers = Math.max(0, stdCost - candCache.savings - candBatch);
    return {
      model: candidate,
      monthlyStandardCost: roundCurrency(stdCost),
      monthlyWithLeversCost: roundCurrency(withLevers),
      savingsVsCurrent: roundCurrency(Math.max(0, currentMonthlyCost - withLevers)),
      meetsQualityRequirement:
        candidate.taskCapabilities[line.taskType] >=
        QUALITY_REQUIRED_RANK[line.qualityRequirement],
      tradeoffNote: candidate.tradeoffNote,
    };
  });

  // Human-readable one-sentence reason & concise headline change
  const actions: string[] = [];
  if (shouldDowngrade) actions.push(`Switch to ${activeModel.name}`);
  if (cachingSavings >= 0.5) actions.push("enable prompt caching");
  if (batchSavings >= 0.5) actions.push(`batch ${line.batchablePct}% async traffic`);
  if (routingSavings >= 0.5 && routingTargetModel) {
    actions.push(`route ${effectiveRoutingSplitPct}% easy queries to ${routingTargetModel.name}`);
  }

  const recommendationSummary =
    actions.length > 0
      ? actions[0].charAt(0).toUpperCase() + actions[0].slice(1) + (actions.length > 1 ? ` + ${actions.slice(1).join(" + ")}` : "")
      : `Keep ${currentModel.name} (already near optimal)`;

  const reasonSentence = buildReasonSentence({
    line,
    currentModel,
    activeModel,
    shouldDowngrade,
    cachingSavings,
    cacheEligible: cacheCalc.eligible,
    prefixTokens: cacheCalc.prefixTokens,
    batchSavings,
    routingSavings,
    routingTargetModel,
    effectiveRoutingSplitPct,
  });

  return {
    line,
    currentModel,
    activeModel,
    routingTargetModel,
    routingSplitPct: effectiveRoutingSplitPct,
    currentMonthlyCost: roundCurrency(currentMonthlyCost),
    downgradeSavings: roundCurrency(downgradeSavings),
    cachingSavings: roundCurrency(cachingSavings),
    batchSavings: roundCurrency(batchSavings),
    routingSavings: roundCurrency(routingSavings),
    optimisedMonthlyCost: roundCurrency(optimisedMonthlyCost),
    meterlineSavings: roundCurrency(meterlineSavings),
    optimisedWithMeterlineCost: roundCurrency(optimisedWithMeterlineCost),
    totalSelfServeSavings: roundCurrency(totalSelfServeSavings),
    recommendationSummary,
    reasonSentence,
    topOptions,
  };
}

function buildReasonSentence(params: {
  line: WorkloadLine;
  currentModel: LlmModel;
  activeModel: LlmModel;
  shouldDowngrade: boolean;
  cachingSavings: number;
  cacheEligible: boolean;
  prefixTokens: number;
  batchSavings: number;
  routingSavings: number;
  routingTargetModel: LlmModel | null;
  effectiveRoutingSplitPct: number;
}): string {
  const parts: string[] = [];

  if (params.shouldDowngrade) {
    parts.push(
      `${params.activeModel.name} meets your "${params.line.qualityRequirement.replace("_", " ")}" bar for ${params.line.taskType} at a lower token rate than ${params.currentModel.name}`
    );
  } else {
    parts.push(
      `${params.currentModel.name} is already the most cost-effective model meeting your quality bar for ${params.line.taskType}`
    );
  }

  if (params.cachingSavings >= 0.5) {
    parts.push(
      `caching your ${Math.round(params.prefixTokens).toLocaleString()}-token prefix cuts repeated real-time input costs`
    );
  } else if (
    params.line.repeatedPrefixPct > 0 &&
    !params.cacheEligible &&
    params.activeModel.cachedInputPer1M !== null
  ) {
    parts.push(
      `your ${Math.round(params.prefixTokens).toLocaleString()}-token prefix is below ${params.activeModel.name}'s ${params.activeModel.minCacheTokens.toLocaleString()}-token cache minimum`
    );
  }

  if (params.batchSavings >= 0.5) {
    parts.push(
      `the ${params.line.batchablePct}% async slice qualifies for a ${Math.round(params.activeModel.batchDiscount * 100)}% batch/off-peak discount`
    );
  }

  if (params.routingSavings >= 0.5 && params.routingTargetModel) {
    parts.push(
      `routing ${params.effectiveRoutingSplitPct}% of simple prompts to ${params.routingTargetModel.name} trims residual spend`
    );
  }

  return parts.join("; ") + ".";
}

export function calculateWorkloadReport(lines: WorkloadLine[]): CostReportSummary {
  const lineResults = lines.map(calculateLineCost);

  const currentMonthlySpend = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.currentMonthlyCost, 0)
  );
  const downgrade = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.downgradeSavings, 0)
  );
  const caching = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.cachingSavings, 0)
  );
  const batch = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.batchSavings, 0)
  );
  const routing = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.routingSavings, 0)
  );
  const optimisedMonthlySpend = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.optimisedMonthlyCost, 0)
  );
  const meterline = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.meterlineSavings, 0)
  );
  const optimisedWithMeterlineSpend = roundCurrency(
    lineResults.reduce((sum, r) => sum + r.optimisedWithMeterlineCost, 0)
  );

  const monthlySelfServeSavings = roundCurrency(
    Math.max(0, currentMonthlySpend - optimisedMonthlySpend)
  );
  const monthlyTotalWithMeterlineSavings = roundCurrency(
    Math.max(0, currentMonthlySpend - optimisedWithMeterlineSpend)
  );
  const annualSelfServeSavings = roundCurrency(monthlySelfServeSavings * 12);
  const annualTotalWithMeterlineSavings = roundCurrency(
    monthlyTotalWithMeterlineSavings * 12
  );
  const savingsPct =
    currentMonthlySpend > 0
      ? Math.round((monthlySelfServeSavings / currentMonthlySpend) * 1000) / 10
      : 0;

  let tierClassification: CostReportSummary["tierClassification"] = "moderate_savings";
  if (monthlyTotalWithMeterlineSavings >= 1000) {
    tierClassification = "high_savings";
  } else if (monthlySelfServeSavings < 50) {
    tierClassification = "already_efficient";
  }

  return {
    lines: lineResults,
    currentMonthlySpend,
    optimisedMonthlySpend,
    optimisedWithMeterlineSpend,
    monthlySelfServeSavings,
    monthlyTotalWithMeterlineSavings,
    annualSelfServeSavings,
    annualTotalWithMeterlineSavings,
    savingsPct,
    leverBreakdown: {
      downgrade,
      caching,
      batch,
      routing,
      meterline,
    },
    tierClassification,
    orderExplanation: [
      "1. Model Downgrade first: moves eligible traffic to the cheapest model meeting your task quality bar so downstream discounts reflect the new rate card.",
      "2. Prompt Caching second: applies provider cache-hit pricing exclusively to the real-time (1 − batch%) share when prefix tokens meet the provider minimum.",
      "3. Batch / Off-Peak third: applies the provider's 50% async discount strictly to the batchable traffic slice, preventing overlap with real-time caching.",
      "4. Complexity Routing fourth: cascades 20% (frontier) or 35% (good-enough) of remaining easy requests to the provider's smallest capable model.",
      "5. Meterline Committed Capacity fifth: applies a flat 20% discount on top of your already-optimised spend, never on inflated list prices.",
    ],
  };
}
