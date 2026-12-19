import {
  CATALOG_LAST_VERIFIED_AT,
  CATALOG_MODELS,
  CATALOG_VERSION,
  type CatalogModel,
} from "../catalog/models";
import {
  getTierPlacement,
  isEligibleForQuality,
  type TierPlacement,
} from "../catalog/tiers";
import type { ProviderId } from "../domain/constants";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "../domain/types";

/**
 * Deterministic cost engine (Prompt 4). Pure TypeScript: no network, no
 * database, no LLM, no React. Same inputs always produce the same outputs.
 *
 * Calculation order per workload line (ARCHITECTURE.md section 6). Each
 * lever's contribution is the delta from the immediately preceding stage,
 * so contributions always sum to baseline - final cost (tested invariant):
 *   1. Baseline      — current model at published list prices.
 *   2. Downgrade     — cheapest model eligible for task + quality req.
 *   3. Routing       — disclosed scenario: `routingShare` of requests (the
 *                      "easy" cohort) on a cheaper distinct model. For
 *                      `must_stay_frontier` the routed model must itself be
 *                      frontier-tier for the task. When the routed tier is
 *                      below the primary quality minimum, the line note says
 *                      the easy cohort is *assumed* to tolerate it.
 *   4. Prompt caching — repeated-prefix tokens at provider cache read/write
 *                      prices (`cacheReadShareOfRepeated` reads, rest writes),
 *                      respecting documented minimum prefix sizes. Applied
 *                      to the models actually selected above, never to a
 *                      replaced model.
 *   5. Batch          — batch-eligible request share at published batch
 *                      prices. Cache and batch stack only where the catalog
 *                      records documented stacking; otherwise caching applies
 *                      to the real-time cohort and batch pricing to the batch
 *                      cohort (no double-counting the same tokens).
 *   6. Meterline      — hypothetical flat 20% off the post-lever spend,
 *                      shown separately (assignment assumption, not a price).
 *
 * Unsupported/unpriced levers contribute zero and produce a note. Negative
 * contributions are surfaced as computed; savings are never clamped into
 * existence.
 */

export interface CostEngineOptions {
  /** Share of requests assumed "easy" and routed to a cheaper model. */
  routingShare: number;
  /** Of repeated-prefix tokens billed as cache reads (rest as writes). */
  cacheReadShareOfRepeated: number;
}

export const DEFAULT_COST_ENGINE_OPTIONS: CostEngineOptions = {
  routingShare: 0.2,
  cacheReadShareOfRepeated: 0.9,
};

export const METERLINE_COMMITTED_DISCOUNT = 0.2 as const;

export interface LeverContributions {
  modelDowngradeUsd: number;
  routingUsd: number;
  cachingUsd: number;
  batchUsd: number;
  meterlineUsd: number;
}

export interface ModelAlternative {
  catalogModelId: string;
  providerId: string;
  apiModelId: string;
  displayName: string;
  tier: TierPlacement;
  estimatedMonthlyUsd: number;
  inputPer1MUsd: number;
  outputPer1MUsd: number;
}

export interface LineCostResult {
  lineId: string;
  providerId: ProviderId;
  modelId: string;
  currentCatalogModelId: string;
  selectedCatalogModelId: string;
  routedCatalogModelId: string | null;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  baselineMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  meterlineMonthlyUsd: number;
  contributionsUsd: LeverContributions;
  alternatives: ModelAlternative[];
  notes: string[];
}

export interface CostEngineResult {
  lines: LineCostResult[];
  totals: {
    baselineMonthlyUsd: number;
    optimizedMonthlyUsd: number;
    meterlineMonthlyUsd: number;
  };
  contributionsUsd: LeverContributions;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  catalogVersion: string;
  assumptions: string[];
  options: CostEngineOptions;
}

export interface CostEngineDeps {
  catalog?: readonly CatalogModel[];
  tierPlacementFor?: (catalogModelId: string, taskType: TaskType) => TierPlacement;
}

interface Cohort {
  model: CatalogModel;
  /** Fraction of the line's requests served by this model. */
  share: number;
}

function cacheAvailable(model: CatalogModel): boolean {
  return (
    model.cache.supported &&
    model.cache.readPer1MUsd !== null &&
    model.cache.writePer1MUsd !== null
  );
}

function batchAvailable(model: CatalogModel): boolean {
  return (
    model.batch.supported &&
    model.batch.inputPer1MUsd !== null &&
    model.batch.outputPer1MUsd !== null
  );
}

function standardMonthlyCost(model: CatalogModel, line: WorkloadLine): number {
  return (
    (line.requestsPerMonth *
      (line.averageInputTokens * model.inputPer1MUsd +
        line.averageOutputTokens * model.outputPer1MUsd)) /
    1_000_000
  );
}

interface StageFlags {
  cache: boolean;
  batch: boolean;
}

function cohortStageCost(
  line: WorkloadLine,
  cohorts: readonly Cohort[],
  stage: StageFlags,
  options: CostEngineOptions,
): number {
  let total = 0;
  const repeatedTokensPerRequest =
    line.averageInputTokens * line.repeatedPrefixShare;

  for (const cohort of cohorts) {
    const model = cohort.model;
    const cacheMinOk =
      model.cache.minPrefixTokens === null ||
      repeatedTokensPerRequest >= model.cache.minPrefixTokens;
    const subCohorts = [
      { share: 1 - line.batchEligibleShare, isBatch: false },
      { share: line.batchEligibleShare, isBatch: true },
    ];

    for (const sub of subCohorts) {
      if (sub.share === 0 || cohort.share === 0) continue;
      const requests =
        line.requestsPerMonth * cohort.share * sub.share;
      const useBatchRates =
        stage.batch && sub.isBatch && batchAvailable(model);
      const inputRate = useBatchRates
        ? (model.batch.inputPer1MUsd as number)
        : model.inputPer1MUsd;
      const outputRate = useBatchRates
        ? (model.batch.outputPer1MUsd as number)
        : model.outputPer1MUsd;

      const inputTokens = requests * line.averageInputTokens;
      const repeatedTokens = inputTokens * line.repeatedPrefixShare;
      const nonRepeatedTokens = inputTokens - repeatedTokens;

      const cacheApplies =
        stage.cache &&
        cacheAvailable(model) &&
        cacheMinOk &&
        (!sub.isBatch || model.batch.stacksWithCache === true);

      let inputCost: number;
      if (cacheApplies) {
        const readPrice = model.cache.readPer1MUsd as number;
        const writePrice = model.cache.writePer1MUsd as number;
        const blendedRepeatedPrice =
          options.cacheReadShareOfRepeated * readPrice +
          (1 - options.cacheReadShareOfRepeated) * writePrice;
        inputCost =
          (nonRepeatedTokens * inputRate +
            repeatedTokens * blendedRepeatedPrice) /
          1_000_000;
      } else {
        inputCost = (inputTokens * inputRate) / 1_000_000;
      }
      const outputCost =
        (requests * line.averageOutputTokens * outputRate) / 1_000_000;

      total += inputCost + outputCost;
    }
  }
  return total;
}

function resolveOptions(
  options: Partial<CostEngineOptions> | undefined,
): CostEngineOptions {
  const resolved: CostEngineOptions = {
    ...DEFAULT_COST_ENGINE_OPTIONS,
    ...options,
  };
  for (const [name, value] of Object.entries(resolved)) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(
        `Cost engine option ${name} must be a finite number in [0, 1]; got ${value}.`,
      );
    }
  }
  return resolved;
}

function calculateLine(
  line: WorkloadLine,
  catalog: readonly CatalogModel[],
  tierFor: (catalogModelId: string, taskType: TaskType) => TierPlacement,
  options: CostEngineOptions,
): LineCostResult {
  const current = findCatalogModelIn(catalog, line.providerId, line.modelId);
  if (!current) {
    throw new Error(
      `Unknown model "${line.modelId}" for provider "${line.providerId}" in catalog ${CATALOG_VERSION}.`,
    );
  }
  const baseline = standardMonthlyCost(current, line);
  const notes: string[] = [];

  // --- Stage 2: downgrade to cheapest eligible model ---
  interface EligibleEntry {
    model: CatalogModel;
    tier: TierPlacement;
    estimatedMonthlyUsd: number;
  }
  const eligible: EligibleEntry[] = catalog
    .filter((model) => {
      const tier = tierFor(model.id, line.taskType);
      return isEligibleForQuality(tier, line.qualityRequirement);
    })
    .map((model) => ({
      model,
      tier: tierFor(model.id, line.taskType),
      estimatedMonthlyUsd: standardMonthlyCost(model, line),
    }))
    .sort(
      (a, b) =>
        a.estimatedMonthlyUsd - b.estimatedMonthlyUsd ||
        a.model.displayName.localeCompare(b.model.displayName),
    );

  let selected = current;
  if (eligible.length === 0) {
    notes.push(
      `No catalog model meets the "${line.qualityRequirement}" requirement for ${line.taskType} with sufficient evidence; keeping the current model (${current.displayName}).`,
    );
  } else if (eligible[0].model.id === current.id) {
    selected = current;
  } else if (eligible[0].estimatedMonthlyUsd < baseline) {
    selected = eligible[0].model;
  } else {
    notes.push(
      `No cheaper eligible model was found for this line; keeping the current model (${current.displayName}).`,
    );
  }
  const afterDowngrade = cohortStageCost(
    line,
    [{ model: selected, share: 1 }],
    { cache: false, batch: false },
    options,
  );

  // --- Stage 3: routing scenario (easy-request cohort) ---
  let routed: CatalogModel | null = null;
  const selectedCost = standardMonthlyCost(selected, line);
  if (options.routingShare > 0) {
    const candidates = catalog
      .filter((model) => {
        if (model.id === selected.id) return false;
        const tier = tierFor(model.id, line.taskType);
        if (tier === "not_recommended" || tier === "insufficient_evidence") {
          return false;
        }
        if (
          line.qualityRequirement === "must_stay_frontier" &&
          tier !== "frontier"
        ) {
          return false;
        }
        return standardMonthlyCost(model, line) < selectedCost;
      })
      .map((model) => ({
        model,
        tier: tierFor(model.id, line.taskType),
        estimatedMonthlyUsd: standardMonthlyCost(model, line),
      }))
      .sort(
        (a, b) =>
          a.estimatedMonthlyUsd - b.estimatedMonthlyUsd ||
          a.model.displayName.localeCompare(b.model.displayName),
      );
    routed = candidates[0]?.model ?? null;
    if (routed) {
      const routedTier = candidates[0].tier;
      if (
        line.qualityRequirement === "good_enough" &&
        routedTier === "economy"
      ) {
        notes.push(
          `Routing assumes the easy-request cohort tolerates an economy-tier model (${routed.displayName}); validate with your own evals before adopting.`,
        );
      }
    } else if (line.qualityRequirement === "must_stay_frontier") {
      notes.push(
        "Routing is disabled for must_stay_frontier: no cheaper frontier-tier model is available for the easy-request cohort.",
      );
    }
  }

  const routingShareEffective = routed ? options.routingShare : 0;
  const cohorts: Cohort[] = routed
    ? [
        { model: selected, share: 1 - routingShareEffective },
        { model: routed, share: routingShareEffective },
      ]
    : [{ model: selected, share: 1 }];
  const afterRouting = cohortStageCost(
    line,
    cohorts,
    { cache: false, batch: false },
    options,
  );

  // --- Stage 4: prompt caching ---
  const repeatedPerRequest =
    line.averageInputTokens * line.repeatedPrefixShare;
  if (line.repeatedPrefixShare > 0) {
    for (const cohort of cohorts) {
      const model = cohort.model;
      if (!cacheAvailable(model)) {
        notes.push(
          `Prompt caching is not calculated for ${model.displayName}: ${model.cache.note}`,
        );
      } else if (
        model.cache.minPrefixTokens !== null &&
        repeatedPerRequest < model.cache.minPrefixTokens
      ) {
        notes.push(
          `Prompt caching is not applied for ${model.displayName}: the repeated prefix per request (~${Math.round(repeatedPerRequest)} tokens) is below the minimum cacheable prefix (${model.cache.minPrefixTokens} tokens).`,
        );
      }
    }
    if (line.batchEligibleShare > 0) {
      for (const cohort of cohorts) {
        const model = cohort.model;
        if (
          cacheAvailable(model) &&
          batchAvailable(model) &&
          model.batch.stacksWithCache !== true
        ) {
          notes.push(
            `Caching and batch pricing are not stacked for ${model.displayName} (stacking not documented for this provider/model): caching is applied to the real-time cohort and batch pricing to the batch cohort.`,
          );
        }
      }
    }
  }
  const afterCaching = cohortStageCost(
    line,
    cohorts,
    { cache: true, batch: false },
    options,
  );

  // --- Stage 5: batch pricing ---
  if (line.batchEligibleShare > 0) {
    for (const cohort of cohorts) {
      const model = cohort.model;
      if (!batchAvailable(model)) {
        notes.push(
          `Batch pricing is not calculated for ${model.displayName}: ${model.batch.note}`,
        );
      }
    }
  }
  const afterBatch = cohortStageCost(
    line,
    cohorts,
    { cache: true, batch: true },
    options,
  );

  // --- Stage 6: Meterline committed capacity (hypothetical 20%) ---
  const afterMeterline = afterBatch * (1 - METERLINE_COMMITTED_DISCOUNT);

  const alternatives: ModelAlternative[] = eligible.slice(0, 3).map((entry) => ({
    catalogModelId: entry.model.id,
    providerId: entry.model.providerId,
    apiModelId: entry.model.apiModelId,
    displayName: entry.model.displayName,
    tier: entry.tier,
    estimatedMonthlyUsd: entry.estimatedMonthlyUsd,
    inputPer1MUsd: entry.model.inputPer1MUsd,
    outputPer1MUsd: entry.model.outputPer1MUsd,
  }));

  return {
    lineId: line.id,
    providerId: line.providerId,
    modelId: line.modelId,
    currentCatalogModelId: current.id,
    selectedCatalogModelId: selected.id,
    routedCatalogModelId: routed?.id ?? null,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    baselineMonthlyUsd: baseline,
    optimizedMonthlyUsd: afterBatch,
    meterlineMonthlyUsd: afterMeterline,
    contributionsUsd: {
      modelDowngradeUsd: baseline - afterDowngrade,
      routingUsd: afterDowngrade - afterRouting,
      cachingUsd: afterRouting - afterCaching,
      batchUsd: afterCaching - afterBatch,
      meterlineUsd: afterBatch - afterMeterline,
    },
    alternatives,
    notes,
  };
}

function findCatalogModelIn(
  catalog: readonly CatalogModel[],
  providerId: WorkloadLine["providerId"],
  apiModelId: string,
): CatalogModel | undefined {
  return catalog.find(
    (model) =>
      model.providerId === providerId && model.apiModelId === apiModelId,
  );
}

/**
 * Run the deterministic cost engine over reviewed workload lines.
 * Throws on unknown current models and invalid options; never invents
 * prices or savings.
 */
export function runCostEngine(
  lines: readonly WorkloadLine[],
  options?: Partial<CostEngineOptions>,
  deps: CostEngineDeps = {},
): CostEngineResult {
  if (lines.length === 0) {
    throw new Error("At least one workload line is required.");
  }
  const resolvedOptions = resolveOptions(options);
  const catalog = deps.catalog ?? CATALOG_MODELS;
  const tierFor = deps.tierPlacementFor ?? getTierPlacement;

  const lineResults = lines.map((line) =>
    calculateLine(line, catalog, tierFor, resolvedOptions),
  );

  const totals = {
    baselineMonthlyUsd: sum(lineResults, (l) => l.baselineMonthlyUsd),
    optimizedMonthlyUsd: sum(lineResults, (l) => l.optimizedMonthlyUsd),
    meterlineMonthlyUsd: sum(lineResults, (l) => l.meterlineMonthlyUsd),
  };
  const contributionsUsd: LeverContributions = {
    modelDowngradeUsd: sum(lineResults, (l) => l.contributionsUsd.modelDowngradeUsd),
    routingUsd: sum(lineResults, (l) => l.contributionsUsd.routingUsd),
    cachingUsd: sum(lineResults, (l) => l.contributionsUsd.cachingUsd),
    batchUsd: sum(lineResults, (l) => l.contributionsUsd.batchUsd),
    meterlineUsd: sum(lineResults, (l) => l.contributionsUsd.meterlineUsd),
  };
  const monthlySavings = totals.baselineMonthlyUsd - totals.optimizedMonthlyUsd;

  return {
    lines: lineResults,
    totals,
    contributionsUsd,
    monthlySavingsUsd: monthlySavings,
    annualSavingsUsd: monthlySavings * 12,
    catalogVersion: CATALOG_VERSION,
    assumptions: [
      `Routing scenario assumes ${Math.round(resolvedOptions.routingShare * 100)}% of requests are easy and can be served by a cheaper model; validate with your own evals.`,
      `Prompt caching assumes ${Math.round(resolvedOptions.cacheReadShareOfRepeated * 100)}% of repeated-prefix tokens bill as cache reads and the rest as writes/refreshes.`,
      "Meterline committed capacity is a hypothetical flat 20% discount on post-optimisation spend (assignment assumption, not a provider price).",
      `Prices from catalog ${CATALOG_VERSION} (checked ${CATALOG_LAST_VERIFIED_AT}); see PRICING_SOURCES.md. Estimates only — actual bills vary with real token mixes.`,
    ],
    options: resolvedOptions,
  };
}

function sum(
  results: readonly LineCostResult[],
  pick: (line: LineCostResult) => number,
): number {
  return results.reduce((acc, line) => acc + pick(line), 0);
}
