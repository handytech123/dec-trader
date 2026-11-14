import { deterministicDomainId, type TradeProposal } from "@autonomous-trading-lab/domain";
import type { StrategyInput, StrategyModule } from "./index.js";

export type RevenueBuybackDecision = "ENTER" | "HOLD" | "EXIT" | "REJECT";

export type RevenueBuybackReason =
  | "BUYBACK_NOT_REVENUE_FUNDED"
  | "BUYBACK_PROGRAM_INACTIVE"
  | "BUYBACKS_DECLINING"
  | "BUYBACK_VALUATION_TOO_HIGH"
  | "INVALID_FEATURES"
  | "PRICE_ALREADY_REFLECTS_GROWTH"
  | "QUALIFIES"
  | "REVENUE_DECLINING"
  | "NOT_SELECTED_BY_UNIVERSE_RANK";

/** Transcript-faithful signal configuration. System risk controls remain outside this strategy. */
export interface RevenueBuybackConfig {
  readonly strategyVersionId: string;
  readonly experimentId: string;
  readonly inputMint: string;
  /** Optional fixed candidate. Omit for universe runs that supply features.candidateMint. */
  readonly outputMint?: string;
  readonly requestedInputAtomic: string;
  readonly proposalLifetimeSeconds: number;
  readonly minimumRevenueGrowthRate: number;
  readonly minimumBuybackGrowthRate: number;
  readonly exitRevenueGrowthRate: number;
  readonly exitBuybackGrowthRate: number;
  readonly maximumMarketCapToAnnualizedBuybacks: number;
  readonly maximumPricePremiumToRevenueGrowthBps: number;
}

export interface RevenueBuybackMetrics {
  readonly revenueGrowthRate: number;
  readonly buybackGrowthRate: number;
  readonly annualizedGrossBuybackYield: number;
  readonly marketCapToAnnualizedRevenue: number;
  readonly marketCapToAnnualizedBuybacks: number;
  readonly pricePremiumToRevenueGrowthBps: number;
}

export interface RevenueBuybackEvaluation {
  readonly decision: RevenueBuybackDecision;
  readonly reasons: readonly RevenueBuybackReason[];
  readonly metrics: RevenueBuybackMetrics | null;
}

export interface RevenueBuybackEligibility {
  readonly eligible: boolean;
  readonly reasons: readonly RevenueBuybackReason[];
}

const numeric = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

function validateConfig(config: RevenueBuybackConfig): void {
  const finite = [
    config.minimumRevenueGrowthRate,
    config.minimumBuybackGrowthRate,
    config.exitRevenueGrowthRate,
    config.exitBuybackGrowthRate,
    config.maximumMarketCapToAnnualizedBuybacks,
    config.maximumPricePremiumToRevenueGrowthBps,
  ];
  if (finite.some((value) => !Number.isFinite(value)))
    throw new Error("revenue-buyback thresholds must be finite");
  if (config.maximumMarketCapToAnnualizedBuybacks <= 0)
    throw new Error("maximum buyback multiple must be positive");
  if (!Number.isInteger(config.proposalLifetimeSeconds) || config.proposalLifetimeSeconds < 1)
    throw new Error("proposal lifetime must be positive");
}

function invalid(currentlyHeld: boolean): RevenueBuybackEvaluation {
  return {
    decision: currentlyHeld ? "EXIT" : "REJECT",
    reasons: ["INVALID_FEATURES"],
    metrics: null,
  };
}

/** The transcript's mandatory first filter: an active program funded by protocol revenue. */
export function evaluateRevenueBuybackEligibility(
  features: StrategyInput["features"],
): RevenueBuybackEligibility {
  const reasons: RevenueBuybackReason[] = [];
  if (features.buybackProgramStatus !== "ACTIVE") reasons.push("BUYBACK_PROGRAM_INACTIVE");
  if (features.buybackFundingSource !== "PROTOCOL_REVENUE")
    reasons.push("BUYBACK_NOT_REVENUE_FUNDED");
  return { eligible: reasons.length === 0, reasons };
}

/**
 * Implements only the transcript thesis: active revenue-funded buybacks, improving revenue and
 * buybacks, an attractive buyback multiple, and a token price that has not already caught up.
 */
export function evaluateRevenueBuybackFundamentals(
  input: StrategyInput,
  config: RevenueBuybackConfig,
  currentlyHeld = false,
): RevenueBuybackEvaluation {
  validateConfig(config);
  const eligibility = evaluateRevenueBuybackEligibility(input.features);
  if (!eligibility.eligible)
    return {
      decision: currentlyHeld ? "EXIT" : "REJECT",
      reasons: eligibility.reasons,
      metrics: null,
    };

  const revenue30dUsd = numeric(input.features.protocolRevenue30dUsd);
  const priorRevenue30dUsd = numeric(input.features.protocolRevenuePrior30dUsd);
  const buyback30dUsd = numeric(input.features.reportedBuyback30dUsd);
  const priorBuyback30dUsd = numeric(input.features.reportedBuybackPrior30dUsd);
  const marketCapUsd = numeric(input.features.circulatingMarketCapUsd);
  const priceReturn30dBps = numeric(input.features.priceReturn30dBps);
  const observedAt = input.features.fundamentalsObservedAt;
  const evaluatedAtMs = Date.parse(input.context.evaluatedAt);
  const observedAtMs = typeof observedAt === "string" ? Date.parse(observedAt) : Number.NaN;

  if (
    revenue30dUsd === null ||
    revenue30dUsd <= 0 ||
    priorRevenue30dUsd === null ||
    priorRevenue30dUsd <= 0 ||
    buyback30dUsd === null ||
    buyback30dUsd <= 0 ||
    priorBuyback30dUsd === null ||
    priorBuyback30dUsd <= 0 ||
    marketCapUsd === null ||
    marketCapUsd <= 0 ||
    priceReturn30dBps === null ||
    !Number.isFinite(evaluatedAtMs) ||
    !Number.isFinite(observedAtMs) ||
    observedAtMs > evaluatedAtMs
  )
    return invalid(currentlyHeld);

  const revenueGrowthRate = revenue30dUsd / priorRevenue30dUsd - 1;
  const buybackGrowthRate = buyback30dUsd / priorBuyback30dUsd - 1;
  const annualizedGrossBuybackYield = (buyback30dUsd * 12) / marketCapUsd;
  const marketCapToAnnualizedRevenue = marketCapUsd / (revenue30dUsd * 12);
  const marketCapToAnnualizedBuybacks = marketCapUsd / (buyback30dUsd * 12);
  const pricePremiumToRevenueGrowthBps = priceReturn30dBps - revenueGrowthRate * 10_000;
  const metrics: RevenueBuybackMetrics = {
    revenueGrowthRate,
    buybackGrowthRate,
    annualizedGrossBuybackYield,
    marketCapToAnnualizedRevenue,
    marketCapToAnnualizedBuybacks,
    pricePremiumToRevenueGrowthBps,
  };

  const exitReasons: RevenueBuybackReason[] = [];
  if (revenueGrowthRate <= config.exitRevenueGrowthRate) exitReasons.push("REVENUE_DECLINING");
  if (buybackGrowthRate <= config.exitBuybackGrowthRate) exitReasons.push("BUYBACKS_DECLINING");
  if (currentlyHeld)
    return exitReasons.length > 0
      ? { decision: "EXIT", reasons: exitReasons, metrics }
      : { decision: "HOLD", reasons: ["QUALIFIES"], metrics };

  const reasons: RevenueBuybackReason[] = [];
  if (revenueGrowthRate < config.minimumRevenueGrowthRate) reasons.push("REVENUE_DECLINING");
  if (buybackGrowthRate < config.minimumBuybackGrowthRate) reasons.push("BUYBACKS_DECLINING");
  if (marketCapToAnnualizedBuybacks > config.maximumMarketCapToAnnualizedBuybacks)
    reasons.push("BUYBACK_VALUATION_TOO_HIGH");
  if (pricePremiumToRevenueGrowthBps > config.maximumPricePremiumToRevenueGrowthBps)
    reasons.push("PRICE_ALREADY_REFLECTS_GROWTH");

  return reasons.length > 0
    ? { decision: "REJECT", reasons, metrics }
    : { decision: "ENTER", reasons: ["QUALIFIES"], metrics };
}

/** Creates research/paper proposals directly from the transcript-faithful signal. */
export function createRevenueBuybackDivergenceStrategy(
  config: RevenueBuybackConfig,
): StrategyModule {
  validateConfig(config);
  return {
    evaluate: (input): readonly TradeProposal[] => {
      const currentlyHeld = input.features.currentlyHeld === true;
      const evaluation = evaluateRevenueBuybackFundamentals(input, config, currentlyHeld);
      if (
        (evaluation.decision !== "ENTER" && evaluation.decision !== "EXIT") ||
        !evaluation.metrics
      )
        return [];
      const outputMint =
        typeof input.features.candidateMint === "string"
          ? input.features.candidateMint
          : config.outputMint;
      if (!outputMint || outputMint === config.inputMint) return [];
      if (evaluation.decision === "ENTER" && input.features.universeRankEligible !== true)
        return [];
      const heldQuantityAtomic = input.features.heldQuantityAtomic;
      if (
        evaluation.decision === "EXIT" &&
        (typeof heldQuantityAtomic !== "string" ||
          !/^\d+$/u.test(heldQuantityAtomic) ||
          BigInt(heldQuantityAtomic) <= 0n)
      )
        return [];
      const metrics = evaluation.metrics;
      const side = evaluation.decision === "EXIT" ? "SELL" : "BUY";
      return [
        {
          proposalId: deterministicDomainId(
            "proposal",
            `${input.context.evaluationId}:${config.strategyVersionId}:${side}`,
          ),
          strategyVersionId: config.strategyVersionId,
          experimentId: config.experimentId,
          side,
          inputMint: side === "BUY" ? config.inputMint : outputMint,
          outputMint: side === "BUY" ? outputMint : config.inputMint,
          requestedInputAtomic:
            side === "BUY" ? config.requestedInputAtomic : (heldQuantityAtomic as string),
          thesisCode: "REVENUE_BUYBACK_DIVERGENCE_V1",
          signalValues: {
            revenueGrowthRate: metrics.revenueGrowthRate,
            buybackGrowthRate: metrics.buybackGrowthRate,
            annualizedGrossBuybackYield: metrics.annualizedGrossBuybackYield,
            marketCapToAnnualizedRevenue: metrics.marketCapToAnnualizedRevenue,
            marketCapToAnnualizedBuybacks: metrics.marketCapToAnnualizedBuybacks,
            pricePremiumToRevenueGrowthBps: metrics.pricePremiumToRevenueGrowthBps,
            universeRank:
              typeof input.features.universeRank === "number" ? input.features.universeRank : null,
            universeScore:
              typeof input.features.universeScore === "number"
                ? input.features.universeScore
                : null,
          },
          validUntil: new Date(
            Date.parse(input.context.evaluatedAt) + config.proposalLifetimeSeconds * 1000,
          ).toISOString(),
        },
      ];
    },
  };
}
