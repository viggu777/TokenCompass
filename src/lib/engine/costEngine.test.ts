import { describe, expect, it } from "vitest";
import type { CatalogModel } from "../catalog/models";
import type { TierPlacement } from "../catalog/tiers";
import { TASK_TYPES } from "../domain/constants";
import type { TaskType, WorkloadLine } from "../domain/types";
import { runCostEngine } from "./costEngine";

function supportedCache(
  readPer1MUsd: number,
  writePer1MUsd: number,
  minPrefixTokens: number | null = null,
): CatalogModel["cache"] {
  return {
    supported: true,
    readPer1MUsd,
    writePer1MUsd,
    minPrefixTokens,
    sourceUrl: "https://example.com/pricing",
    note: "synthetic test model",
  };
}

function supportedBatch(
  inputPer1MUsd: number,
  outputPer1MUsd: number,
  stacksWithCache = false,
): CatalogModel["batch"] {
  return {
    supported: true,
    inputPer1MUsd,
    outputPer1MUsd,
    maxDelayHours: 24,
    stacksWithCache,
    sourceUrl: "https://example.com/pricing",
    note: "synthetic test model",
  };
}

const noCache: CatalogModel["cache"] = {
  supported: false,
  readPer1MUsd: null,
  writePer1MUsd: null,
  minPrefixTokens: null,
  sourceUrl: null,
  note: "caching unsupported (synthetic)",
};
const noBatch: CatalogModel["batch"] = {
  supported: false,
  inputPer1MUsd: null,
  outputPer1MUsd: null,
  maxDelayHours: null,
  stacksWithCache: null,
  sourceUrl: null,
  note: "batch unsupported (synthetic)",
};

function makeModel(
  id: string,
  inputPer1MUsd: number,
  outputPer1MUsd: number,
  cache: CatalogModel["cache"],
  batch: CatalogModel["batch"],
): CatalogModel {
  return {
    id,
    providerId: "openai",
    displayName: id,
    apiModelId: id,
    tierLabel: "mid",
    contextWindowTokens: null,
    inputPer1MUsd,
    outputPer1MUsd,
    cache,
    batch,
    pricingSourceUrl: "https://example.com/pricing",
    pricingCheckedAt: "2026-12-18",
    note: "synthetic test model",
  };
}

/** A: frontier, expensive. B: mid, cheaper, cache+batch. C: economy, cheapest, no levers. */
const modelA = makeModel("test-a", 10, 30, supportedCache(1, 12.5), supportedBatch(5, 15));
const modelB = makeModel("test-b", 2, 10, supportedCache(0.2, 2.5), supportedBatch(1, 5));
const modelC = makeModel("test-c", 0.2, 1, noCache, noBatch);
const syntheticCatalog: CatalogModel[] = [modelA, modelB, modelC];

function allTasks(placement: TierPlacement): Record<TaskType, TierPlacement> {
  return Object.fromEntries(
    TASK_TYPES.map((task) => [task, placement]),
  ) as Record<TaskType, TierPlacement>;
}

const defaultMatrix: Record<string, Record<TaskType, TierPlacement>> = {
  "test-a": allTasks("frontier"),
  "test-b": allTasks("mid"),
  "test-c": allTasks("economy"),
};

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    providerId: "openai",
    modelId: "test-a",
    requestsPerMonth: 10_000,
    averageInputTokens: 1_000,
    averageOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    batchEligibleShare: 0,
    ...overrides,
  };
}

function runSynthetic(
  line: WorkloadLine,
  options?: Parameters<typeof runCostEngine>[1],
  matrix: Record<string, Record<TaskType, TierPlacement>> = defaultMatrix,
  catalog: CatalogModel[] = syntheticCatalog,
) {
  return runCostEngine([line], options, {
    catalog,
    tierPlacementFor: (modelId, task) =>
      matrix[modelId]?.[task] ?? "insufficient_evidence",
  });
}

describe("cost engine: baseline and downgrade", () => {
  it("calculates baseline from per-1M list prices and downgrades only to eligible models", () => {
    // Baseline A: 10,000 * (1000*$10 + 500*$30)/1M = $250.
    // good_enough excludes economy C, so the cheapest eligible model is B: $70.
    const result = runSynthetic(makeLine(), { routingShare: 0 });
    const [line] = result.lines;
    expect(line.baselineMonthlyUsd).toBeCloseTo(250, 6);
    expect(line.selectedCatalogModelId).toBe("test-b");
    expect(line.optimizedMonthlyUsd).toBeCloseTo(70, 6);
    expect(line.contributionsUsd.modelDowngradeUsd).toBeCloseTo(180, 6);
    expect(line.contributionsUsd.routingUsd).toBe(0);
    expect(line.contributionsUsd.cachingUsd).toBe(0);
    expect(line.contributionsUsd.batchUsd).toBe(0);
    expect(result.totals.meterlineMonthlyUsd).toBeCloseTo(56, 6);
    expect(line.contributionsUsd.meterlineUsd).toBeCloseTo(14, 6);
  });

  it("selects the economy model only under cheapest_that_works", () => {
    const result = runSynthetic(
      makeLine({ qualityRequirement: "cheapest_that_works" }),
      { routingShare: 0 },
    );
    expect(result.lines[0].selectedCatalogModelId).toBe("test-c");
    expect(result.lines[0].optimizedMonthlyUsd).toBeCloseTo(7, 6);
  });

  it("never selects a non-frontier model under must_stay_frontier, and disables routing", () => {
    const result = runSynthetic(
      makeLine({ qualityRequirement: "must_stay_frontier" }),
      { routingShare: 0.2 },
    );
    const [line] = result.lines;
    expect(line.selectedCatalogModelId).toBe("test-a");
    expect(line.routedCatalogModelId).toBeNull();
    expect(line.contributionsUsd.routingUsd).toBe(0);
    expect(line.optimizedMonthlyUsd).toBeCloseTo(250, 6);
  });
});

describe("cost engine: routing scenario", () => {
  it("routes the assumed easy share to a cheaper distinct model", () => {
    // Primary B ($70 full traffic); 20% easy cohort on C ($7 full traffic):
    // optimized = 0.8*$70 + 0.2*$7 = $57.40, routing contribution $12.60.
    const result = runSynthetic(makeLine(), { routingShare: 0.2 });
    const [line] = result.lines;
    expect(line.selectedCatalogModelId).toBe("test-b");
    expect(line.routedCatalogModelId).toBe("test-c");
    expect(line.optimizedMonthlyUsd).toBeCloseTo(57.4, 6);
    expect(line.contributionsUsd.routingUsd).toBeCloseTo(12.6, 6);
  });
});

describe("cost engine: caching and batch levers", () => {
  const bFrontierMatrix = {
    ...defaultMatrix,
    "test-b": allTasks("frontier" as TierPlacement),
  };

  it("prices caching with provider read/write rates on the repeated prefix", () => {
    // B alone: baseline $70. Repeated = 50% of input tokens.
    // Input: 5M non-repeated * $2 + 5M repeated * (0.9*$0.20 + 0.1*$2.50)
    //      = $10 + $2.15 = $12.15; output $50 -> optimized $62.15.
    const result = runSynthetic(
      makeLine({
        modelId: "test-b",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.5,
      }),
      { routingShare: 0 },
      bFrontierMatrix,
    );
    const [line] = result.lines;
    expect(line.optimizedMonthlyUsd).toBeCloseTo(62.15, 6);
    expect(line.contributionsUsd.cachingUsd).toBeCloseTo(7.85, 6);
  });

  it("applies no caching below the documented minimum prefix", () => {
    const catalogWithMin = [
      modelA,
      makeModel(
        "test-b",
        2,
        10,
        supportedCache(0.2, 2.5, 1_024),
        supportedBatch(1, 5),
      ),
      modelC,
    ];
    // Repeated prefix = 500 tokens/request < 1024 minimum.
    const result = runSynthetic(
      makeLine({
        modelId: "test-b",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixShare: 0.5,
      }),
      { routingShare: 0 },
      bFrontierMatrix,
      catalogWithMin,
    );
    const [line] = result.lines;
    expect(line.contributionsUsd.cachingUsd).toBe(0);
    expect(line.optimizedMonthlyUsd).toBeCloseTo(70, 6);
    expect(line.notes.some((n) => n.includes("below the minimum"))).toBe(true);
  });

  it("applies batch prices once, only to the batch-eligible share", () => {
    // B alone, 50% batch-eligible, no repeated prefix:
    // real-time 5,000 req @ standard = $35 (input $10 + output $25);
    // batch 5,000 req @ batch = $17.50 (input $5 + output $12.50). Total $52.50.
    const result = runSynthetic(
      makeLine({
        modelId: "test-b",
        qualityRequirement: "must_stay_frontier",
        batchEligibleShare: 0.5,
      }),
      { routingShare: 0 },
      bFrontierMatrix,
    );
    const [line] = result.lines;
    expect(line.optimizedMonthlyUsd).toBeCloseTo(52.5, 6);
    expect(line.contributionsUsd.batchUsd).toBeCloseTo(17.5, 6);
    expect(line.contributionsUsd.cachingUsd).toBe(0);
  });
});

describe("cost engine: no double counting (mandatory invariant)", () => {
  it("sequential lever contributions reconcile exactly to baseline - meterline total", () => {
    const result = runSynthetic(
      makeLine({ repeatedPrefixShare: 0.5, batchEligibleShare: 0.5 }),
      { routingShare: 0.2, cacheReadShareOfRepeated: 0.9 },
    );
    const [line] = result.lines;
    const c = line.contributionsUsd;
    const sumContributions =
      c.modelDowngradeUsd +
      c.routingUsd +
      c.cachingUsd +
      c.batchUsd +
      c.meterlineUsd;
    expect(line.baselineMonthlyUsd - line.meterlineMonthlyUsd).toBeCloseTo(
      sumContributions,
      6,
    );
    for (const value of Object.values(c)) {
      expect(value).toBeGreaterThanOrEqual(0);
    }
    expect(line.optimizedMonthlyUsd).toBeLessThanOrEqual(
      line.baselineMonthlyUsd,
    );
    // Totals reconcile the same way.
    const t = result.totals;
    expect(t.baselineMonthlyUsd - t.meterlineMonthlyUsd).toBeCloseTo(
      result.contributionsUsd.modelDowngradeUsd +
        result.contributionsUsd.routingUsd +
        result.contributionsUsd.cachingUsd +
        result.contributionsUsd.batchUsd +
        result.contributionsUsd.meterlineUsd,
      6,
    );
  });
});

describe("cost engine: honesty and validation", () => {
  it("reports zero self-serve savings for an already-cheapest workload", () => {
    const result = runSynthetic(
      makeLine({
        modelId: "test-c",
        qualityRequirement: "cheapest_that_works",
      }),
      { routingShare: 0.2 },
    );
    const [line] = result.lines;
    expect(line.selectedCatalogModelId).toBe("test-c");
    expect(line.optimizedMonthlyUsd).toBeCloseTo(line.baselineMonthlyUsd, 6);
    expect(line.contributionsUsd.modelDowngradeUsd).toBe(0);
    expect(line.contributionsUsd.cachingUsd).toBe(0);
    expect(line.contributionsUsd.batchUsd).toBe(0);
    expect(result.monthlySavingsUsd).toBeCloseTo(0, 6);
    // Meterline 20% is still shown separately, as an assumption.
    expect(line.contributionsUsd.meterlineUsd).toBeCloseTo(
      line.baselineMonthlyUsd * 0.2,
      6,
    );
  });

  it("throws on an unknown current model", () => {
    expect(() =>
      runSynthetic(makeLine({ modelId: "does-not-exist" }), { routingShare: 0 }),
    ).toThrow(/Unknown model/);
  });

  it("throws on out-of-range engine options", () => {
    expect(() => runSynthetic(makeLine(), { routingShare: 1.5 })).toThrow(
      RangeError,
    );
  });
});

describe("cost engine: real catalog sanity", () => {
  it("runs against the shipped catalog with sorted top-3 alternatives and reconciling totals", () => {
    const result = runCostEngine([
      {
        id: "real-1",
        providerId: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 40_000,
        averageInputTokens: 1_200,
        averageOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixShare: 0.4,
        batchEligibleShare: 0.1,
      },
    ]);
    const [line] = result.lines;
    expect(line.baselineMonthlyUsd).toBeCloseTo(216, 6);
    expect(line.alternatives.length).toBeGreaterThanOrEqual(1);
    expect(line.alternatives.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < line.alternatives.length; i++) {
      expect(line.alternatives[i].estimatedMonthlyUsd).toBeGreaterThanOrEqual(
        line.alternatives[i - 1].estimatedMonthlyUsd,
      );
    }
    const c = line.contributionsUsd;
    expect(
      line.baselineMonthlyUsd - line.meterlineMonthlyUsd,
    ).toBeCloseTo(
      c.modelDowngradeUsd + c.routingUsd + c.cachingUsd + c.batchUsd + c.meterlineUsd,
      6,
    );
    expect(result.annualSavingsUsd).toBeCloseTo(
      result.monthlySavingsUsd * 12,
      6,
    );
  });
});
