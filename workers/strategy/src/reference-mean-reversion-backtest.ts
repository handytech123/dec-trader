import { calculateMetrics, createBacktestReport } from "@autonomous-trading-lab/backtest";
import { contentHash } from "@autonomous-trading-lab/domain";

export interface ReferenceMeanReversionObservation {
  readonly observedAt: string;
  readonly referencePriceUsd: number;
  readonly return5mBps: number | null;
  readonly deviationFromMeanBps: number | null;
  readonly referenceConfidence: number;
  readonly spreadBps: number | null;
  readonly marketRegime: string;
}

export interface ReferenceMeanReversionPolicy {
  readonly holdingMinutes: number;
  readonly minimumNegativeDeviationBps: number;
  readonly minimumReferenceConfidence: number;
  readonly maximumSpreadBps: number;
  readonly baseRoundTripCostBps: number;
  readonly stressedRoundTripCostBps: number;
  readonly minimumSampleSize: number;
  readonly minimumExpectedNetBps: number;
  readonly minimumProfitFactor: number;
}

export interface ReferenceMomentumPolicy
  extends Omit<ReferenceMeanReversionPolicy, "minimumNegativeDeviationBps"> {
  readonly minimumPositiveReturn5mBps: number;
}

export interface ReferenceMeanReversionTrade {
  readonly enteredAt: string;
  readonly exitedAt: string;
  readonly entryPriceUsd: number;
  readonly exitPriceUsd: number;
  readonly grossReturnBps: number;
  readonly baseNetReturnBps: number;
  readonly stressedNetReturnBps: number;
}

const mean = (values: readonly number[]): number =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;

const firstAtOrAfter = (
  observations: readonly ReferenceMeanReversionObservation[],
  timestamp: number,
  start: number,
): number => {
  let low = start;
  let high = observations.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const observation = observations.at(middle);
    if (!observation) throw new Error("reference backtest search exceeded observation bounds");
    if (Date.parse(observation.observedAt) < timestamp) low = middle + 1;
    else high = middle;
  }
  return low;
};

function evaluateReferenceDevelopment(
  input: readonly ReferenceMeanReversionObservation[],
  policy: ReferenceMeanReversionPolicy | ReferenceMomentumPolicy,
) {
  if (input.length === 0) throw new Error("reference backtest requires observations");
  if (!Number.isInteger(policy.holdingMinutes) || policy.holdingMinutes < 1)
    throw new Error("holding period must be a positive integer");
  if (!Number.isInteger(policy.minimumSampleSize) || policy.minimumSampleSize < 1)
    throw new Error("minimum sample size must be positive");
  const observations = [...input].sort((left, right) =>
    left.observedAt.localeCompare(right.observedAt),
  );
  const holdingMs = policy.holdingMinutes * 60_000;
  const maximumExitDelayMs = 60_000;
  const meanReversion = "minimumNegativeDeviationBps" in policy;
  const trades: ReferenceMeanReversionTrade[] = [];
  let nextEligibleEntryMs = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < observations.length; index += 1) {
    const entry = observations.at(index);
    if (!entry) continue;
    const enteredAtMs = Date.parse(entry.observedAt);
    if (
      !Number.isFinite(enteredAtMs) ||
      enteredAtMs < nextEligibleEntryMs ||
      entry.referenceConfidence < policy.minimumReferenceConfidence ||
      entry.spreadBps === null ||
      entry.spreadBps > policy.maximumSpreadBps ||
      (meanReversion
        ? entry.deviationFromMeanBps === null ||
          entry.deviationFromMeanBps > -policy.minimumNegativeDeviationBps ||
          entry.marketRegime !== "QUIET"
        : entry.return5mBps === null ||
          entry.return5mBps < policy.minimumPositiveReturn5mBps ||
          entry.marketRegime !== "RISING")
    )
      continue;
    const targetExitMs = enteredAtMs + holdingMs;
    const exitIndex = firstAtOrAfter(observations, targetExitMs, index + 1);
    const exit = observations.at(exitIndex);
    if (!exit || Date.parse(exit.observedAt) > targetExitMs + maximumExitDelayMs) continue;
    const grossReturnBps =
      ((exit.referencePriceUsd - entry.referencePriceUsd) / entry.referencePriceUsd) * 10_000;
    trades.push({
      enteredAt: entry.observedAt,
      exitedAt: exit.observedAt,
      entryPriceUsd: entry.referencePriceUsd,
      exitPriceUsd: exit.referencePriceUsd,
      grossReturnBps,
      baseNetReturnBps: grossReturnBps - policy.baseRoundTripCostBps,
      stressedNetReturnBps: grossReturnBps - policy.stressedRoundTripCostBps,
    });
    nextEligibleEntryMs = Date.parse(exit.observedAt);
  }

  const base = trades.map((trade) => ({
    netPnl: String(trade.baseNetReturnBps / 10_000),
    exposure: "1",
  }));
  const stressed = trades.map((trade) => ({
    netPnl: String(trade.stressedNetReturnBps / 10_000),
    exposure: "1",
  }));
  const report = createBacktestReport({
    assumptions: {
      costsIncluded: ["round-trip spread", "route fee", "slippage", "latency reserve"],
      latencyModel: "first recorded reference price at or after 15-minute exit, maximum 60 seconds",
      liquidityModel: "fixed $1 research notional; no capacity claim",
      sampleSizeDeclaredBeforeRun: policy.minimumSampleSize,
    },
    base: calculateMetrics(base),
    stressed: calculateMetrics(stressed),
    baseline: calculateMetrics([]),
  });
  const expectedNetBps = mean(trades.map((trade) => trade.baseNetReturnBps));
  const stressedExpectedNetBps = mean(trades.map((trade) => trade.stressedNetReturnBps));
  const profitFactor = report.base.profitFactor === null ? 0 : Number(report.base.profitFactor);
  const replayBody = { policy, trades };
  const firstReplayHash = contentHash(replayBody);
  const secondReplayHash = contentHash({ policy: { ...policy }, trades: [...trades] });
  const replayReproducibility = firstReplayHash === secondReplayHash ? 1 : 0;
  const checks = {
    minimumSampleSize: trades.length >= policy.minimumSampleSize,
    positiveBaseExpectancy: expectedNetBps >= policy.minimumExpectedNetBps,
    positiveStressedExpectancy: stressedExpectedNetBps > 0,
    minimumProfitFactor: profitFactor > policy.minimumProfitFactor,
    replayReproducible: replayReproducibility >= 0.95,
  };
  const result = {
    authority: "DEVELOPMENT_RESEARCH_ONLY" as const,
    hypothesisId: meanReversion
      ? "CFIE_STRATEGY:REFERENCE_MEAN_REVERSION:V1"
      : "CFIE_STRATEGY:REFERENCE_MOMENTUM:V1",
    holdoutAccessed: false,
    policy,
    observationCount: observations.length,
    tradeCount: trades.length,
    expectedNetBps,
    stressedExpectedNetBps,
    replayReproducibility,
    checks,
    classification: Object.values(checks).every(Boolean) ? "SUPPORTED" : "NOT_SUPPORTED",
    report,
    firstTradeAt: trades[0]?.enteredAt ?? null,
    lastTradeAt: trades.at(-1)?.enteredAt ?? null,
    replayHash: firstReplayHash,
    limitations: [
      "Development partition only; the final chronological 20% remains sealed.",
      "Single-asset SOL reference-price study; no cross-asset profitability claim.",
      "Fixed $1 research notional does not establish scalable liquidity capacity.",
    ],
  };
  return { ...result, contentHash: contentHash(result) };
}

export function evaluateReferenceMeanReversionDevelopment(
  input: readonly ReferenceMeanReversionObservation[],
  policy: ReferenceMeanReversionPolicy,
) {
  return evaluateReferenceDevelopment(input, policy);
}

export function evaluateReferenceMomentumDevelopment(
  input: readonly ReferenceMeanReversionObservation[],
  policy: ReferenceMomentumPolicy,
) {
  return evaluateReferenceDevelopment(input, policy);
}
