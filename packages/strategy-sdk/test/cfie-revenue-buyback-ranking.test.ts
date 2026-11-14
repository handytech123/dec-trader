import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import { describe, expect, it } from "vitest";
import {
  rankRevenueBuybackCandidates,
  type RevenueBuybackCandidate,
  type RevenueBuybackRankingConfig,
} from "../src/index.js";

const context = {
  evaluationId: deterministicDomainId("evaluation", "buyback-ranking"),
  evaluatedAt: "2026-10-26T20:00:00.000Z",
  mode: "PAPER" as const,
  portfolioSnapshotId: deterministicDomainId("portfolio", "buyback-ranking"),
  featureSnapshotId: deterministicDomainId("feature", "buyback-ranking"),
};

const rankingConfig: RevenueBuybackRankingConfig = {
  fundamental: {
    strategyVersionId: deterministicDomainId("strategy_version", "buyback-ranking-v1"),
    experimentId: deterministicDomainId("experiment", "buyback-ranking-v1"),
    inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    outputMint: "So11111111111111111111111111111111111111112",
    requestedInputAtomic: "1000000",
    proposalLifetimeSeconds: 300,
    minimumRevenueGrowthRate: 0,
    minimumBuybackGrowthRate: 0,
    exitRevenueGrowthRate: 0,
    exitBuybackGrowthRate: 0,
    maximumMarketCapToAnnualizedBuybacks: 10,
    maximumPricePremiumToRevenueGrowthBps: 1_500,
  },
  topN: 2,
  weights: {
    revenueGrowth: 0.25,
    grossBuybackYield: 0.25,
    buybackAcceleration: 0.2,
    categoryRelativeValue: 0.2,
    priceLag: 0.1,
  },
};

const features = {
  fundamentalsObservedAt: "2026-10-26T08:00:00.000Z",
  buybackProgramStatus: "ACTIVE",
  buybackFundingSource: "PROTOCOL_REVENUE",
  protocolRevenue30dUsd: 6_000_000,
  protocolRevenuePrior30dUsd: 4_000_000,
  reportedBuyback30dUsd: 4_800_000,
  reportedBuybackPrior30dUsd: 3_000_000,
  circulatingMarketCapUsd: 300_000_000,
  priceReturn30dBps: 2_000,
};

function candidate(
  candidateId: string,
  overrides: Readonly<Record<string, number | string | boolean | null>> = {},
  category = "launchpad",
): RevenueBuybackCandidate {
  return { candidateId, category, input: { context, features: { ...features, ...overrides } } };
}

describe("transcript-faithful revenue-buyback ranking", () => {
  it("ranks by revenue growth, buyback growth, gross yield, value, and price lag", () => {
    const result = rankRevenueBuybackCandidates(
      [
        candidate("strong", {
          protocolRevenue30dUsd: 8_000_000,
          reportedBuyback30dUsd: 5_500_000,
          reportedBuybackPrior30dUsd: 2_500_000,
          circulatingMarketCapUsd: 260_000_000,
          priceReturn30dBps: 1_000,
        }),
        candidate("ordinary"),
        candidate("no-buybacks", { buybackProgramStatus: "NONE" }),
      ],
      rankingConfig,
    );
    expect(result.ranked.map((row) => row.candidateId)).toEqual(["strong", "ordinary"]);
    expect(result.excluded[0]?.reasons).toContain("BUYBACK_PROGRAM_INACTIVE");
  });

  it("does not let unrelated safety metadata veto or change a rank", () => {
    const result = rankRevenueBuybackCandidates(
      [
        candidate("with-metadata", {
          tokenEmissions30dUsd: 1_000_000_000,
          unlockUsdNext30d: 1_000_000_000,
          executableLiquidityUsd: 1,
          revenueQualityScore: 0,
          broadMarketRiskScore: 1,
          marketRegime: "FALLING",
        }),
        candidate("without-metadata"),
      ],
      rankingConfig,
    );
    expect(result.ranked).toHaveLength(2);
    expect(result.excluded).toEqual([]);
  });

  it("compares valuation within category", () => {
    const result = rankRevenueBuybackCandidates(
      [
        candidate("launchpad-cheap", { circulatingMarketCapUsd: 200_000_000 }),
        candidate("launchpad-expensive", { circulatingMarketCapUsd: 400_000_000 }),
        candidate("dex-only-member", {}, "dex"),
      ],
      { ...rankingConfig, topN: 3 },
    );
    const byId = new Map(result.ranked.map((row) => [row.candidateId, row]));
    expect(byId.get("launchpad-cheap")?.components.categoryRelativeValue).toBe(1);
    expect(byId.get("launchpad-expensive")?.components.categoryRelativeValue).toBe(0.5);
    expect(byId.get("dex-only-member")?.components.categoryRelativeValue).toBe(1);
  });
});
