import { describe, expect, it } from "vitest";
import { PROVIDER_IDS, TASK_TYPES } from "../domain/constants";
import {
  CATALOG_LAST_VERIFIED_AT,
  CATALOG_MODELS,
  findCatalogModel,
  getCatalogModelsByProvider,
} from "./models";
import { TASK_TIER_MATRIX } from "./tiers";

describe("catalog integrity", () => {
  it("has exactly 18 priced models: 3 per provider across 6 providers", () => {
    expect(CATALOG_MODELS).toHaveLength(18);
    for (const providerId of PROVIDER_IDS) {
      expect(getCatalogModelsByProvider(providerId)).toHaveLength(3);
    }
  });

  it("every model has a source URL, checked date, and non-negative prices", () => {
    for (const model of CATALOG_MODELS) {
      expect(model.pricingSourceUrl).toMatch(/^https:\/\//);
      expect(model.pricingCheckedAt).toBe(CATALOG_LAST_VERIFIED_AT);
      expect(model.inputPer1MUsd).toBeGreaterThanOrEqual(0);
      expect(model.outputPer1MUsd).toBeGreaterThanOrEqual(0);
      expect(model.apiModelId.length).toBeGreaterThan(0);
    }
  });

  it("model IDs are unique per provider and internal IDs are unique", () => {
    const internalIds = CATALOG_MODELS.map((m) => m.id);
    expect(new Set(internalIds).size).toBe(internalIds.length);
    const apiKeys = CATALOG_MODELS.map((m) => `${m.providerId}:${m.apiModelId}`);
    expect(new Set(apiKeys).size).toBe(apiKeys.length);
  });

  it("finds models by provider + exact API model ID", () => {
    expect(
      findCatalogModel("anthropic", "claude-sonnet-5-5")?.displayName,
    ).toBe("Claude Sonnet 5.5");
    expect(findCatalogModel("openai", "does-not-exist")).toBeUndefined();
  });

  it("unsupported cache/batch levers carry no prices", () => {
    for (const model of CATALOG_MODELS) {
      if (!model.cache.supported) {
        expect(model.cache.readPer1MUsd).toBeNull();
        expect(model.cache.writePer1MUsd).toBeNull();
      } else {
        expect(model.cache.readPer1MUsd).not.toBeNull();
        expect(model.cache.writePer1MUsd).not.toBeNull();
      }
      if (!model.batch.supported) {
        expect(model.batch.inputPer1MUsd).toBeNull();
        expect(model.batch.outputPer1MUsd).toBeNull();
      } else {
        expect(model.batch.inputPer1MUsd).not.toBeNull();
        expect(model.batch.outputPer1MUsd).not.toBeNull();
      }
    }
  });

  it("tier matrix covers every model for every task type", () => {
    for (const model of CATALOG_MODELS) {
      const rowForModel = TASK_TIER_MATRIX[model.id];
      expect(rowForModel).toBeDefined();
      for (const taskType of TASK_TYPES) {
        expect(rowForModel[taskType]).toBeDefined();
      }
    }
    expect(Object.keys(TASK_TIER_MATRIX)).toHaveLength(18);
  });
});
