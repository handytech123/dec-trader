import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import { describe, expect, it } from "vitest";
import {
  runRevenueBuybackWalkForward,
  verifyRevenueBuybackReplay,
  type RevenueBuybackHistoricalObservation,
  type RevenueBuybackWalkForwardConfig,
} from "../src/index.js";

const config: RevenueBuybackWalkForwardConfig = {
  ranking: {
    fundamental: {
      strategyVersionId: deterministicDomainId("strategy_version", "walk-forward-buybacks"),
      experimentId: deterministicDomainId("experiment", "walk-forward-buybacks"),
      inputMint: "USDC",
      requestedInputAtomic: "1000000",
      proposalLifetimeSeconds: 300,
      minimumRevenueGrowthRate: 0,
      minimumBuybackGrowthRate: 0,
      exitRevenueGrowthRate: 0,
      exitBuybackGrowthRate: 0,
      maximumMarketCapToAnnualizedBuybacks: 10,
      maximumPricePremiumToRevenueGrowthBps: 1_500,
    },
    topN: 1,
    weights: {
      revenueGrowth: 0.25,
      grossBuybackYield: 0.25,
      buybackAcceleration: 0.2,
      categoryRelativeValue: 0.2,
      priceLag: 0.1,
    },
  },
  notionalUsd: 100,
  developmentFraction: 0.5,
  costs: [
    { name: "base", costPerSideBps: 100 },
    { name: "stressed", costPerSideBps: 250 },
  ],
};

function observation(
  observedAt: string,
  candidateMint: string,
  tokenPriceUsd: number,
  growing: boolean,
): RevenueBuybackHistoricalObservation {
  return {
    observedAt,
    candidateMint,
    category: "launchpad",
    protocolRevenue30dUsd: growing ? 2_000_000 : 900_000,
    protocolRevenuePrior30dUsd: 1_000_000,
    reportedBuyback30dUsd: growing ? 1_000_000 : 400_000,
    reportedBuybackPrior30dUsd: 500_000,
    circulatingMarketCapUsd: 50_000_000,
    tokenPriceUsd,
    priceReturn30dBps: 500,
  };
}

describe("revenue-buyback walk-forward experiment", () => {
  it("ranks entries, exits on deterioration, and reports stressed costs separately", () => {
    const records = [
      observation("2026-01-01T00:00:00.000Z", "A", 1, true),
      observation("2026-01-01T00:00:00.000Z", "B", 1, true),
      observation("2026-02-01T00:00:00.000Z", "A", 2, false),
      observation("2026-02-01T00:00:00.000Z", "B", 1.1, true),
      observation("2026-03-01T00:00:00.000Z", "A", 2.2, true),
      observation("2026-03-01T00:00:00.000Z", "B", 0.8, false),
    ];
    const report = runRevenueBuybackWalkForward(records, config);
    expect(report.closedTrades.length).toBeGreaterThan(0);
    expect(report.scorecards).toHaveLength(2);
    expect(Number(report.scorecards[1]?.all.netPnl)).toBeLessThan(
      Number(report.scorecards[0]?.all.netPnl),
    );
    expect(report.noTradeBaseline.tradeCount).toBe(0);
  });

  it("replays identically regardless of input order", () => {
    const records = [
      observation("2026-01-01T00:00:00.000Z", "A", 1, true),
      observation("2026-02-01T00:00:00.000Z", "A", 1.5, false),
    ];
    expect(verifyRevenueBuybackReplay(records, config)).toMatchObject({ reproducible: true });
  });

  it("rejects duplicate point-in-time observations", () => {
    const record = observation("2026-01-01T00:00:00.000Z", "A", 1, true);
    expect(() => runRevenueBuybackWalkForward([record, record], config)).toThrow(
      "duplicate observation",
    );
  });
});
