import { contentHash, deterministicDomainId } from "@autonomous-trading-lab/domain";
import {
  evaluateRevenueBuybackFundamentals,
  rankRevenueBuybackCandidates,
  type RevenueBuybackRankingConfig,
  type StrategyInput,
} from "@autonomous-trading-lab/strategy-sdk";
import { Decimal } from "decimal.js";
import { calculateMetrics, type ClosedTrade, type PerformanceMetrics } from "./metrics.js";

export interface RevenueBuybackHistoricalObservation {
  readonly observedAt: string;
  readonly candidateMint: string;
  readonly category: string;
  readonly protocolRevenue30dUsd: number;
  readonly protocolRevenuePrior30dUsd: number;
  readonly reportedBuyback30dUsd: number;
  readonly reportedBuybackPrior30dUsd: number;
  readonly circulatingMarketCapUsd: number;
  readonly tokenPriceUsd: number;
  readonly priceReturn30dBps: number;
}

export interface RevenueBuybackCostScenario {
  readonly name: string;
  /** Applied independently on entry notional and exit proceeds. */
  readonly costPerSideBps: number;
}

export interface RevenueBuybackWalkForwardConfig {
  readonly ranking: RevenueBuybackRankingConfig;
  readonly notionalUsd: number;
  readonly developmentFraction: number;
  readonly costs: readonly RevenueBuybackCostScenario[];
}

export interface RevenueBuybackClosedTrade {
  readonly candidateMint: string;
  readonly enteredAt: string;
  readonly exitedAt: string;
  readonly entryPriceUsd: number;
  readonly exitPriceUsd: number;
  readonly grossReturn: number;
  readonly exitReasons: readonly string[];
}

export interface RevenueBuybackScenarioScorecard {
  readonly scenario: string;
  readonly costPerSideBps: number;
  readonly development: PerformanceMetrics;
  readonly evaluation: PerformanceMetrics;
  readonly all: PerformanceMetrics;
}

export interface RevenueBuybackWalkForwardReport {
  readonly authority: "OFFLINE_RESEARCH_ONLY";
  readonly observationCount: number;
  readonly batchCount: number;
  readonly developmentEndAt: string;
  readonly closedTrades: readonly RevenueBuybackClosedTrade[];
  readonly openPositionCount: number;
  readonly scorecards: readonly RevenueBuybackScenarioScorecard[];
  readonly noTradeBaseline: PerformanceMetrics;
  readonly replayHash: `sha256:${string}`;
}

interface OpenPosition {
  readonly candidateMint: string;
  readonly enteredAt: string;
  readonly entryPriceUsd: number;
}

function validateConfig(config: RevenueBuybackWalkForwardConfig): void {
  if (!Number.isFinite(config.notionalUsd) || config.notionalUsd <= 0)
    throw new Error("notionalUsd must be positive");
  if (
    !Number.isFinite(config.developmentFraction) ||
    config.developmentFraction <= 0 ||
    config.developmentFraction >= 1
  )
    throw new Error("developmentFraction must be between zero and one");
  if (config.costs.length === 0) throw new Error("at least one cost scenario is required");
  if (
    new Set(config.costs.map((scenario) => scenario.name)).size !== config.costs.length ||
    config.costs.some(
      (scenario) =>
        !scenario.name || !Number.isFinite(scenario.costPerSideBps) || scenario.costPerSideBps < 0,
    )
  )
    throw new Error("cost scenarios must have unique names and non-negative finite costs");
}

function strategyInput(
  observation: RevenueBuybackHistoricalObservation,
  evaluatedAt: string,
): StrategyInput {
  return {
    context: {
      evaluationId: deterministicDomainId(
        "evaluation",
        `revenue-buyback-walk-forward:${observation.candidateMint}:${evaluatedAt}`,
      ),
      evaluatedAt,
      mode: "BACKTEST",
      portfolioSnapshotId: deterministicDomainId("portfolio", "revenue-buyback-walk-forward"),
      featureSnapshotId: deterministicDomainId(
        "feature",
        `${observation.candidateMint}:${observation.observedAt}`,
      ),
    },
    features: {
      candidateMint: observation.candidateMint,
      fundamentalsObservedAt: observation.observedAt,
      buybackProgramStatus: "ACTIVE",
      buybackFundingSource: "PROTOCOL_REVENUE",
      protocolRevenue30dUsd: observation.protocolRevenue30dUsd,
      protocolRevenuePrior30dUsd: observation.protocolRevenuePrior30dUsd,
      reportedBuyback30dUsd: observation.reportedBuyback30dUsd,
      reportedBuybackPrior30dUsd: observation.reportedBuybackPrior30dUsd,
      circulatingMarketCapUsd: observation.circulatingMarketCapUsd,
      tokenPriceUsd: observation.tokenPriceUsd,
      priceReturn30dBps: observation.priceReturn30dBps,
    },
  };
}

function scenarioTrade(
  trade: RevenueBuybackClosedTrade,
  notionalUsd: number,
  costPerSideBps: number,
): ClosedTrade {
  const notional = new Decimal(notionalUsd);
  const exitValue = notional.mul(trade.exitPriceUsd).div(trade.entryPriceUsd);
  const costRate = new Decimal(costPerSideBps).div(10_000);
  const netPnl = exitValue
    .minus(notional)
    .minus(notional.mul(costRate))
    .minus(exitValue.mul(costRate));
  return { netPnl: netPnl.toString(), exposure: notional.toString() };
}

export function runRevenueBuybackWalkForward(
  observations: readonly RevenueBuybackHistoricalObservation[],
  config: RevenueBuybackWalkForwardConfig,
): RevenueBuybackWalkForwardReport {
  validateConfig(config);
  if (observations.length < 2) throw new Error("at least two observations are required");
  const identities = new Set<string>();
  const batches = new Map<string, RevenueBuybackHistoricalObservation[]>();
  for (const observation of observations) {
    if (!Number.isFinite(Date.parse(observation.observedAt)))
      throw new Error("every observation must have a valid timestamp");
    if (!Number.isFinite(observation.tokenPriceUsd) || observation.tokenPriceUsd <= 0)
      throw new Error("every observation must have a positive token price");
    const identity = `${observation.candidateMint}:${observation.observedAt}`;
    if (identities.has(identity)) throw new Error(`duplicate observation: ${identity}`);
    identities.add(identity);
    const batch = batches.get(observation.observedAt) ?? [];
    batch.push(observation);
    batches.set(observation.observedAt, batch);
  }
  const batchTimes = [...batches.keys()].sort();
  if (batchTimes.length < 2) throw new Error("at least two chronological batches are required");
  const developmentBatchCount = Math.max(
    1,
    Math.min(batchTimes.length - 1, Math.floor(batchTimes.length * config.developmentFraction)),
  );
  const developmentEndAt = batchTimes[developmentBatchCount - 1];
  if (!developmentEndAt) throw new Error("development split is empty");
  const positions = new Map<string, OpenPosition>();
  const closedTrades: RevenueBuybackClosedTrade[] = [];

  for (const observedAt of batchTimes) {
    const batch = batches.get(observedAt) ?? [];
    const byMint = new Map(batch.map((observation) => [observation.candidateMint, observation]));
    for (const position of [...positions.values()].sort((left, right) =>
      left.candidateMint.localeCompare(right.candidateMint),
    )) {
      const observation = byMint.get(position.candidateMint);
      if (!observation) continue;
      const evaluation = evaluateRevenueBuybackFundamentals(
        strategyInput(observation, observedAt),
        config.ranking.fundamental,
        true,
      );
      if (evaluation.decision !== "EXIT") continue;
      closedTrades.push({
        candidateMint: position.candidateMint,
        enteredAt: position.enteredAt,
        exitedAt: observedAt,
        entryPriceUsd: position.entryPriceUsd,
        exitPriceUsd: observation.tokenPriceUsd,
        grossReturn: observation.tokenPriceUsd / position.entryPriceUsd - 1,
        exitReasons: evaluation.reasons,
      });
      positions.delete(position.candidateMint);
    }

    const ranking = rankRevenueBuybackCandidates(
      batch.map((observation) => ({
        candidateId: observation.candidateMint,
        category: observation.category,
        input: strategyInput(observation, observedAt),
      })),
      config.ranking,
    );
    for (const selected of ranking.ranked) {
      if (positions.has(selected.candidateId)) continue;
      const observation = byMint.get(selected.candidateId);
      if (!observation) throw new Error("ranked observation is unavailable");
      positions.set(selected.candidateId, {
        candidateMint: selected.candidateId,
        enteredAt: observedAt,
        entryPriceUsd: observation.tokenPriceUsd,
      });
    }
  }

  const scorecards = config.costs.map((scenario) => {
    const all = closedTrades.map((trade) =>
      scenarioTrade(trade, config.notionalUsd, scenario.costPerSideBps),
    );
    const development = closedTrades.flatMap((trade) =>
      trade.exitedAt <= developmentEndAt
        ? [scenarioTrade(trade, config.notionalUsd, scenario.costPerSideBps)]
        : [],
    );
    const evaluation = closedTrades.flatMap((trade) =>
      trade.exitedAt > developmentEndAt
        ? [scenarioTrade(trade, config.notionalUsd, scenario.costPerSideBps)]
        : [],
    );
    return {
      scenario: scenario.name,
      costPerSideBps: scenario.costPerSideBps,
      development: calculateMetrics(development),
      evaluation: calculateMetrics(evaluation),
      all: calculateMetrics(all),
    };
  });
  const body = {
    authority: "OFFLINE_RESEARCH_ONLY" as const,
    observationCount: observations.length,
    batchCount: batchTimes.length,
    developmentEndAt,
    closedTrades,
    openPositionCount: positions.size,
    scorecards,
    noTradeBaseline: calculateMetrics([]),
  };
  return { ...body, replayHash: contentHash(body) };
}

export function verifyRevenueBuybackReplay(
  observations: readonly RevenueBuybackHistoricalObservation[],
  config: RevenueBuybackWalkForwardConfig,
): { readonly reproducible: boolean; readonly firstHash: string; readonly secondHash: string } {
  const firstHash = runRevenueBuybackWalkForward(observations, config).replayHash;
  const secondHash = runRevenueBuybackWalkForward([...observations].reverse(), config).replayHash;
  return { reproducible: firstHash === secondHash, firstHash, secondHash };
}
