import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import { describe, expect, it } from "vitest";
import {
  createRevenueBuybackDivergenceStrategy,
  evaluateRevenueBuybackEligibility,
  evaluateRevenueBuybackFundamentals,
  type RevenueBuybackConfig,
} from "../src/index.js";

const context = {
  evaluationId: deterministicDomainId("evaluation", "revenue-buyback"),
  evaluatedAt: "2026-10-26T20:00:00.000Z",
  mode: "PAPER" as const,
  portfolioSnapshotId: deterministicDomainId("portfolio", "revenue-buyback"),
  featureSnapshotId: deterministicDomainId("feature", "revenue-buyback"),
};

const config: RevenueBuybackConfig = {
  strategyVersionId: deterministicDomainId("strategy_version", "revenue-buyback-v1"),
  experimentId: deterministicDomainId("experiment", "revenue-buyback-v1"),
  inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  outputMint: "So11111111111111111111111111111111111111112",
  requestedInputAtomic: "1000000",
  proposalLifetimeSeconds: 300,
  minimumRevenueGrowthRate: 0,
  minimumBuybackGrowthRate: 0,
  exitRevenueGrowthRate: 0,
  exitBuybackGrowthRate: 0,
  maximumMarketCapToAnnualizedBuybacks: 8,
  maximumPricePremiumToRevenueGrowthBps: 1_000,
};

const qualifying = {
  universeRankEligible: true,
  fundamentalsObservedAt: "2026-10-26T08:00:00.000Z",
  protocolRevenue30dUsd: 6_000_000,
  protocolRevenuePrior30dUsd: 4_000_000,
  reportedBuyback30dUsd: 4_800_000,
  reportedBuybackPrior30dUsd: 3_000_000,
  buybackProgramStatus: "ACTIVE",
  buybackFundingSource: "PROTOCOL_REVENUE",
  circulatingMarketCapUsd: 300_000_000,
  priceReturn30dBps: 2_000,
};

describe("transcript-faithful revenue-buyback strategy", () => {
  it("uses only active revenue-funded buybacks as the universe gate", () => {
    expect(
      evaluateRevenueBuybackEligibility({
        buybackProgramStatus: "ACTIVE",
        buybackFundingSource: "PROTOCOL_REVENUE",
      }),
    ).toEqual({ eligible: true, reasons: [] });

    const ineligible = evaluateRevenueBuybackEligibility({
      buybackProgramStatus: "NONE",
      buybackFundingSource: "TREASURY_RESERVES",
    });
    expect(ineligible.reasons).toEqual(["BUYBACK_PROGRAM_INACTIVE", "BUYBACK_NOT_REVENUE_FUNDED"]);
  });

  it("enters when revenue and buybacks grow while valuation and price still lag", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      { context, features: qualifying },
      config,
    );
    expect(evaluation.decision).toBe("ENTER");
    expect(evaluation.metrics?.revenueGrowthRate).toBeCloseTo(0.5);
    expect(evaluation.metrics?.buybackGrowthRate).toBeCloseTo(0.6);
    expect(evaluation.metrics?.annualizedGrossBuybackYield).toBeCloseTo(0.192);
    expect(
      createRevenueBuybackDivergenceStrategy(config).evaluate({ context, features: qualifying }),
    ).toHaveLength(1);
  });

  it("uses the candidate mint carried by a universe snapshot", async () => {
    const strategy = createRevenueBuybackDivergenceStrategy({
      ...config,
      outputMint: undefined,
    });
    const proposals = await strategy.evaluate({
      context,
      features: {
        ...qualifying,
        candidateMint: "CandidateMint111111111111111111111111111111",
      },
    });
    expect(proposals).toHaveLength(1);
    expect(proposals[0]?.outputMint).toBe("CandidateMint111111111111111111111111111111");
  });

  it("fails closed when a universe snapshot has no candidate mint", async () => {
    const strategy = createRevenueBuybackDivergenceStrategy({
      ...config,
      outputMint: undefined,
    });
    expect(await strategy.evaluate({ context, features: qualifying })).toEqual([]);
  });

  it("ignores the removed safety metadata when producing the experiment signal", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      {
        context,
        features: {
          ...qualifying,
          tokenEmissions30dUsd: 99_000_000,
          unlockUsdNext30d: 99_000_000,
          executableLiquidityUsd: 1,
          fullyDilutedValuationUsd: 99_000_000_000,
          revenueQualityScore: 0,
          broadMarketRiskScore: 1,
          marketRegime: "FALLING",
        },
      },
      config,
    );
    expect(evaluation.decision).toBe("ENTER");
  });

  it("exits when revenue rolls over", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      {
        context,
        features: {
          ...qualifying,
          protocolRevenue30dUsd: 3_000_000,
          protocolRevenuePrior30dUsd: 4_000_000,
        },
      },
      config,
      true,
    );
    expect(evaluation.decision).toBe("EXIT");
    expect(evaluation.reasons).toContain("REVENUE_DECLINING");
  });

  it("emits a sell proposal for a held position when fundamentals roll over", async () => {
    const strategy = createRevenueBuybackDivergenceStrategy(config);
    const proposals = await strategy.evaluate({
      context,
      features: {
        ...qualifying,
        currentlyHeld: true,
        heldQuantityAtomic: "2500000",
        protocolRevenue30dUsd: 3_000_000,
        protocolRevenuePrior30dUsd: 4_000_000,
      },
    });
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      side: "SELL",
      inputMint: config.outputMint,
      outputMint: config.inputMint,
      requestedInputAtomic: "2500000",
    });
  });

  it("does not enter a candidate omitted by the universe ranking", async () => {
    const strategy = createRevenueBuybackDivergenceStrategy(config);
    expect(
      await strategy.evaluate({
        context,
        features: { ...qualifying, universeRankEligible: false },
      }),
    ).toEqual([]);
  });

  it("exits when buybacks roll over", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      {
        context,
        features: {
          ...qualifying,
          reportedBuyback30dUsd: 2_000_000,
          reportedBuybackPrior30dUsd: 3_000_000,
        },
      },
      config,
      true,
    );
    expect(evaluation.decision).toBe("EXIT");
    expect(evaluation.reasons).toContain("BUYBACKS_DECLINING");
  });

  it("rejects a token after price has already outrun its revenue growth", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      { context, features: { ...qualifying, priceReturn30dBps: 7_000 } },
      config,
    );
    expect(evaluation.decision).toBe("REJECT");
    expect(evaluation.reasons).toContain("PRICE_ALREADY_REFLECTS_GROWTH");
  });

  it("rejects future-dated inputs to preserve point-in-time testing", () => {
    const evaluation = evaluateRevenueBuybackFundamentals(
      {
        context,
        features: { ...qualifying, fundamentalsObservedAt: "2026-10-27T00:00:00.000Z" },
      },
      config,
    );
    expect(evaluation).toMatchObject({ decision: "REJECT", reasons: ["INVALID_FEATURES"] });
  });
});
