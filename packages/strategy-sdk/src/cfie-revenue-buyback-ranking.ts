import type { StrategyInput } from "./index.js";
import {
  evaluateRevenueBuybackFundamentals,
  type RevenueBuybackConfig,
  type RevenueBuybackMetrics,
  type RevenueBuybackReason,
} from "./cfie-revenue-buyback.js";

export type RevenueBuybackRankingExclusion = RevenueBuybackReason;

export interface RevenueBuybackCandidate {
  readonly candidateId: string;
  readonly category: string;
  readonly input: StrategyInput;
}

export interface RevenueBuybackRankingWeights {
  readonly revenueGrowth: number;
  readonly grossBuybackYield: number;
  readonly buybackAcceleration: number;
  readonly categoryRelativeValue: number;
  readonly priceLag: number;
}

export interface RevenueBuybackRankingConfig {
  readonly fundamental: RevenueBuybackConfig;
  readonly topN: number;
  readonly weights: RevenueBuybackRankingWeights;
}

export interface RevenueBuybackScoreComponents {
  readonly revenueGrowth: number;
  readonly grossBuybackYield: number;
  readonly buybackAcceleration: number;
  readonly categoryRelativeValue: number;
  readonly priceLag: number;
}

export interface RankedRevenueBuybackCandidate {
  readonly candidateId: string;
  readonly category: string;
  readonly rank: number;
  readonly score: number;
  readonly metrics: RevenueBuybackMetrics;
  readonly components: RevenueBuybackScoreComponents;
}

export interface ExcludedRevenueBuybackCandidate {
  readonly candidateId: string;
  readonly reasons: readonly RevenueBuybackRankingExclusion[];
}

export interface RevenueBuybackRankingResult {
  readonly ranked: readonly RankedRevenueBuybackCandidate[];
  readonly excluded: readonly ExcludedRevenueBuybackCandidate[];
}

interface ScreenedCandidate {
  readonly candidateId: string;
  readonly category: string;
  readonly metrics: RevenueBuybackMetrics;
}

function validateConfig(config: RevenueBuybackRankingConfig): void {
  if (!Number.isInteger(config.topN) || config.topN < 1) throw new Error("topN must be positive");
  const weights = [
    config.weights.revenueGrowth,
    config.weights.grossBuybackYield,
    config.weights.buybackAcceleration,
    config.weights.categoryRelativeValue,
    config.weights.priceLag,
  ];
  if (weights.some((weight) => !Number.isFinite(weight) || weight < 0))
    throw new Error("ranking weights must be finite and non-negative");
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (Math.abs(total - 1) > 1e-9) throw new Error("ranking weights must sum to one");
}

function percentile(value: number, population: readonly number[], higherIsBetter: boolean): number {
  if (population.length === 1) return 1;
  const noWorse = population.filter((other) =>
    higherIsBetter ? other <= value : other >= value,
  ).length;
  return noWorse / population.length;
}

/** Ranks only by the factors described in the transcript; no external safety filters participate. */
export function rankRevenueBuybackCandidates(
  candidates: readonly RevenueBuybackCandidate[],
  config: RevenueBuybackRankingConfig,
): RevenueBuybackRankingResult {
  validateConfig(config);
  const screened: ScreenedCandidate[] = [];
  const excluded: ExcludedRevenueBuybackCandidate[] = [];

  for (const candidate of candidates) {
    const evaluation = evaluateRevenueBuybackFundamentals(candidate.input, config.fundamental);
    if (evaluation.decision !== "ENTER" || !evaluation.metrics) {
      excluded.push({ candidateId: candidate.candidateId, reasons: evaluation.reasons });
      continue;
    }
    screened.push({
      candidateId: candidate.candidateId,
      category: candidate.category,
      metrics: evaluation.metrics,
    });
  }

  const revenueGrowth = screened.map((candidate) => candidate.metrics.revenueGrowthRate);
  const grossBuybackYield = screened.map(
    (candidate) => candidate.metrics.annualizedGrossBuybackYield,
  );
  const buybackAcceleration = screened.map((candidate) => candidate.metrics.buybackGrowthRate);
  const priceLag = screened.map((candidate) => candidate.metrics.pricePremiumToRevenueGrowthBps);

  const scored = screened.map((candidate) => {
    const categoryMultiples = screened
      .filter((other) => other.category === candidate.category)
      .map((other) => other.metrics.marketCapToAnnualizedBuybacks);
    const components: RevenueBuybackScoreComponents = {
      revenueGrowth: percentile(candidate.metrics.revenueGrowthRate, revenueGrowth, true),
      grossBuybackYield: percentile(
        candidate.metrics.annualizedGrossBuybackYield,
        grossBuybackYield,
        true,
      ),
      buybackAcceleration: percentile(
        candidate.metrics.buybackGrowthRate,
        buybackAcceleration,
        true,
      ),
      categoryRelativeValue: percentile(
        candidate.metrics.marketCapToAnnualizedBuybacks,
        categoryMultiples,
        false,
      ),
      priceLag: percentile(candidate.metrics.pricePremiumToRevenueGrowthBps, priceLag, false),
    };
    const score =
      components.revenueGrowth * config.weights.revenueGrowth +
      components.grossBuybackYield * config.weights.grossBuybackYield +
      components.buybackAcceleration * config.weights.buybackAcceleration +
      components.categoryRelativeValue * config.weights.categoryRelativeValue +
      components.priceLag * config.weights.priceLag;
    return { ...candidate, score, components };
  });

  scored.sort(
    (left, right) => right.score - left.score || left.candidateId.localeCompare(right.candidateId),
  );
  const ranked = scored.slice(0, config.topN).map((candidate, index) => ({
    candidateId: candidate.candidateId,
    category: candidate.category,
    rank: index + 1,
    score: candidate.score,
    metrics: candidate.metrics,
    components: candidate.components,
  }));
  return { ranked, excluded };
}
