export interface ResearchStrategyCatalogEntry {
  readonly strategyId: string;
  readonly version: string;
  readonly moduleKey: string;
  readonly experimentSeed: string;
  readonly dataBridge: "CFIE_MARKET_V2" | "REVENUE_BUYBACK_FUNDAMENTALS_V1";
}

/**
 * Authoritative experiment inventory. Test cases are deliberately not counted here.
 * Every entry must have its own immutable strategy version and experiment identity.
 */
export const RESEARCH_STRATEGY_CATALOG = [
  {
    strategyId: "CFIE_RESPONSE_FAILURE",
    version: "2",
    moduleKey: "CFIE_RESPONSE_FAILURE_V1",
    experimentSeed: "cfie-response-failure-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_FLOW_CONFIRMED_MOMENTUM",
    version: "2",
    moduleKey: "CFIE_FLOW_CONFIRMED_MOMENTUM_V1",
    experimentSeed: "cfie-flow-confirmed-momentum-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_POST_FLOW_CONTINUATION",
    version: "2",
    moduleKey: "CFIE_POST_FLOW_CONTINUATION_V1",
    experimentSeed: "cfie-post-flow-continuation-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_POST_FLOW_REVERSAL",
    version: "2",
    moduleKey: "CFIE_POST_FLOW_REVERSAL_V1",
    experimentSeed: "cfie-post-flow-reversal-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_LIQUIDITY_CONFIRMED_BREAKOUT",
    version: "2",
    moduleKey: "CFIE_LIQUIDITY_CONFIRMED_BREAKOUT_V1",
    experimentSeed: "cfie-liquidity-breakout-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_CROSS_VENUE_DISLOCATION",
    version: "2",
    moduleKey: "CFIE_CROSS_VENUE_DISLOCATION_V1",
    experimentSeed: "cfie-cross-venue-dislocation-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_FLOW_AWARE_MEAN_REVERSION",
    version: "2",
    moduleKey: "CFIE_FLOW_AWARE_MEAN_REVERSION_V1",
    experimentSeed: "cfie-flow-aware-mean-reversion-v1",
    dataBridge: "CFIE_MARKET_V2",
  },
  {
    strategyId: "CFIE_REVENUE_BUYBACK_DIVERGENCE",
    version: "1",
    moduleKey: "CFIE_REVENUE_BUYBACK_DIVERGENCE_V1",
    experimentSeed: "cfie-revenue-buyback-divergence-v1",
    dataBridge: "REVENUE_BUYBACK_FUNDAMENTALS_V1",
  },
] as const satisfies readonly ResearchStrategyCatalogEntry[];

export type ResearchStrategyId = (typeof RESEARCH_STRATEGY_CATALOG)[number]["strategyId"];

export function researchExperimentSeed(strategyId: ResearchStrategyId): string {
  const entry = RESEARCH_STRATEGY_CATALOG.find((candidate) => candidate.strategyId === strategyId);
  if (!entry) throw new Error(`unknown research strategy: ${strategyId}`);
  return entry.experimentSeed;
}

export const NO_TRADE_CONTROL = {
  strategyId: "NO_TRADE_BASELINE",
  version: "1",
  moduleKey: "NO_TRADE_BASELINE_V1",
} as const;
