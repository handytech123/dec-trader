import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import {
  ResearchDatabase,
  RevenueBuybackFundamentalsStore,
} from "@autonomous-trading-lab/ingestion";
import {
  createRevenueBuybackDivergenceStrategy,
  runStrategyProposalEvaluation,
} from "@autonomous-trading-lab/strategy-sdk";
import { StrategyProposalService } from "../src/service.js";
import { PostgresStrategyStore } from "../src/store.js";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  for (const directory of temporaryDirectories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

describe("strategy store", () => {
  it("persists an idempotent no-trade evaluation through the leased queue", async () => {
    const directory = await mkdtemp(join(tmpdir(), "cfie-strategy-"));
    temporaryDirectories.push(directory);
    const migrations = new ResearchDatabase(directory);
    await migrations.migrate(resolve(process.cwd(), "infra/postgres/migrations"));
    await migrations.close();
    const store = new PostgresStrategyStore(directory);
    try {
      expect(
        await store.enqueueLatestCfieResearchSnapshot([
          deterministicDomainId("strategy_version", "unregistered-research-candidate"),
        ]),
      ).toEqual([]);
      const strategyVersionId = await store.registerStrategy({
        strategyId: "NO_TRADE_BASELINE",
        version: "1",
        status: "SHADOW_ELIGIBLE",
        moduleKey: "NO_TRADE_BASELINE_V1",
        configuration: { purpose: "pipeline-control" },
        registeredAt: "2026-10-12T00:00:00.000Z",
      });
      const snapshot = {
        featureSnapshotId: deterministicDomainId("feature", "integration-feature"),
        portfolioSnapshotId: deterministicDomainId("portfolio", "integration-portfolio"),
        observedAt: "2026-10-12T00:00:00.000Z",
        mode: "SHADOW" as const,
        features: { flowZScore: 0 },
        provenance: {
          pointInTimeVerified: true,
          latestSourceAt: "2026-10-11T23:59:30.000Z",
          maximumAgeSeconds: 60,
        },
        strategyVersionIds: [strategyVersionId],
      };
      const firstId = await store.enqueueSnapshot(snapshot);
      expect(await store.enqueueSnapshot(snapshot)).toBe(firstId);
      const service = new StrategyProposalService(
        store,
        new Map([["NO_TRADE_BASELINE_V1", { evaluate: () => [] }]]),
        "integration-owner",
      );
      expect(await service.runCycle()).toEqual({ claimed: 1, completed: 1, failed: 0 });
      expect(await service.runCycle()).toEqual({ claimed: 0, completed: 0, failed: 0 });
      expect(await store.status()).toEqual({
        pending: 0,
        processing: 0,
        complete: 1,
        failed: 0,
        evaluations: 1,
        proposals: 0,
      });
      expect(await store.comparison()).toEqual([
        {
          strategyId: "NO_TRADE_BASELINE",
          version: "1",
          status: "SHADOW_ELIGIBLE",
          evaluations: 1,
          proposals: 0,
          noTrades: 1,
          latestEvaluationAt: "2026-10-12T00:00:00.000Z",
        },
      ]);
    } finally {
      await store.close();
    }
  }, 20_000);

  it("bridges each revenue-buyback candidate into its isolated experiment", async () => {
    const directory = await mkdtemp(join(tmpdir(), "cfie-buyback-strategy-"));
    temporaryDirectories.push(directory);
    const migrations = new ResearchDatabase(directory);
    await migrations.migrate(resolve(process.cwd(), "infra/postgres/migrations"));
    await migrations.close();
    const fundamentals = new RevenueBuybackFundamentalsStore(directory);
    await fundamentals.persist([
      {
        provider: "DEFILLAMA_COINGECKO",
        protocolSlug: "raydium-amm",
        protocolName: "Raydium AMM",
        candidateMint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
        coingeckoId: "raydium",
        symbol: "RAY",
        category: "Dexs",
        observedAt: "2026-10-26T20:00:00.000Z",
        protocolRevenue30dUsd: 2_000_000,
        protocolRevenuePrior30dUsd: 1_500_000,
        reportedBuyback30dUsd: 1_000_000,
        reportedBuybackPrior30dUsd: 800_000,
        circulatingMarketCapUsd: 100_000_000,
        tokenPriceUsd: 1.5,
        priceReturn30dBps: 500,
        buybackMethodology: "Fees allocated to RAY token buybacks.",
      },
    ]);
    await fundamentals.close();
    let store = new PostgresStrategyStore(directory);
    try {
      const strategyVersionId = await store.registerStrategy({
        strategyId: "CFIE_REVENUE_BUYBACK_DIVERGENCE",
        version: "1",
        status: "RESEARCH_ONLY",
        moduleKey: "CFIE_REVENUE_BUYBACK_DIVERGENCE_V1",
        configuration: { dataBridge: "REVENUE_BUYBACK_FUNDAMENTALS_V1" },
        registeredAt: "2026-10-26T00:00:00.000Z",
      });
      const fundamentalConfig = {
        strategyVersionId,
        experimentId: deterministicDomainId("experiment", "buyback-integration"),
        inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        requestedInputAtomic: "1000000",
        proposalLifetimeSeconds: 300,
        minimumRevenueGrowthRate: 0,
        minimumBuybackGrowthRate: 0,
        exitRevenueGrowthRate: 0,
        exitBuybackGrowthRate: 0,
        maximumMarketCapToAnnualizedBuybacks: 10,
        maximumPricePremiumToRevenueGrowthBps: 0,
      } as const;
      const rankingConfig = {
        fundamental: fundamentalConfig,
        topN: 5,
        weights: {
          revenueGrowth: 0.25,
          grossBuybackYield: 0.25,
          buybackAcceleration: 0.2,
          categoryRelativeValue: 0.2,
          priceLag: 0.1,
        },
      } as const;
      const strategy = createRevenueBuybackDivergenceStrategy(fundamentalConfig);
      expect(
        await store.enqueueLatestRevenueBuybackSnapshots(strategyVersionId, rankingConfig),
      ).toHaveLength(1);
      const service = new StrategyProposalService(
        store,
        new Map([["CFIE_REVENUE_BUYBACK_DIVERGENCE_V1", strategy]]),
        "buyback-integration-owner",
      );
      expect(await service.runCycle()).toEqual({ claimed: 1, completed: 1, failed: 0 });
      expect(await store.status()).toMatchObject({ evaluations: 1, proposals: 1 });

      await store.close();
      const rollover = new RevenueBuybackFundamentalsStore(directory);
      await rollover.persist([
        {
          provider: "DEFILLAMA_COINGECKO",
          protocolSlug: "raydium-amm",
          protocolName: "Raydium AMM",
          candidateMint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
          coingeckoId: "raydium",
          symbol: "RAY",
          category: "Dexs",
          observedAt: "2026-10-26T21:00:00.000Z",
          protocolRevenue30dUsd: 1_000_000,
          protocolRevenuePrior30dUsd: 1_500_000,
          reportedBuyback30dUsd: 500_000,
          reportedBuybackPrior30dUsd: 800_000,
          circulatingMarketCapUsd: 80_000_000,
          tokenPriceUsd: 1.25,
          priceReturn30dBps: -500,
          buybackMethodology: "Fees allocated to RAY token buybacks.",
        },
      ]);
      await rollover.close();
      store = new PostgresStrategyStore(directory);
      expect(
        await store.enqueueLatestRevenueBuybackSnapshots(strategyVersionId, rankingConfig),
      ).toHaveLength(1);
      const exitJobs = await store.claimJobs("buyback-exit-owner", 10, 60_000);
      expect(exitJobs).toHaveLength(1);
      const exitJob = exitJobs[0];
      expect(exitJob?.features).toMatchObject({
        currentlyHeld: true,
        backtestAction: "EXIT",
      });
      if (!exitJob) throw new Error("expected a revenue-buyback exit job");
      const exitResult = await runStrategyProposalEvaluation(strategy, {
        strategyVersionId,
        context: {
          evaluationId: exitJob.evaluationId,
          evaluatedAt: exitJob.observedAt,
          mode: exitJob.mode,
          portfolioSnapshotId: exitJob.portfolioSnapshotId,
          featureSnapshotId: exitJob.featureSnapshotId,
        },
        features: exitJob.features,
      });
      await store.completeJob(exitJob, "buyback-exit-owner", exitResult);
      expect(await store.revenueBuybackBacktestScorecard()).toMatchObject({
        openPositions: 0,
        closedPositions: 1,
        losses: 1,
      });
    } finally {
      await store.close();
    }
  }, 20_000);
});
