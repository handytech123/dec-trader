import { describe, expect, it } from "vitest";
import { NO_TRADE_CONTROL, RESEARCH_STRATEGY_CATALOG } from "../src/strategy-catalog.js";

describe("research strategy catalog", () => {
  it("tracks eight real research strategies separately from the control", () => {
    expect(RESEARCH_STRATEGY_CATALOG).toHaveLength(8);
    expect(RESEARCH_STRATEGY_CATALOG.map((entry) => entry.strategyId)).not.toContain(
      NO_TRADE_CONTROL.strategyId,
    );
  });

  it("assigns unique strategy, module, version, and experiment identities", () => {
    const identities = RESEARCH_STRATEGY_CATALOG.map(
      (entry) => `${entry.strategyId}:${entry.version}`,
    );
    const moduleKeys = RESEARCH_STRATEGY_CATALOG.map((entry) => entry.moduleKey);
    const experimentSeeds = RESEARCH_STRATEGY_CATALOG.map((entry) => entry.experimentSeed);
    expect(new Set(identities).size).toBe(RESEARCH_STRATEGY_CATALOG.length);
    expect(new Set(moduleKeys).size).toBe(RESEARCH_STRATEGY_CATALOG.length);
    expect(new Set(experimentSeeds).size).toBe(RESEARCH_STRATEGY_CATALOG.length);
  });

  it("keeps the fundamental strategy off the generic market-data bridge", () => {
    expect(
      RESEARCH_STRATEGY_CATALOG.filter(
        (entry) => entry.dataBridge === "REVENUE_BUYBACK_FUNDAMENTALS_V1",
      ).map((entry) => entry.strategyId),
    ).toEqual(["CFIE_REVENUE_BUYBACK_DIVERGENCE"]);
  });
});
