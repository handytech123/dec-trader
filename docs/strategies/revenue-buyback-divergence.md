# Revenue–Buyback Divergence (transcript-faithful experiment)

Status: `RESEARCH_ONLY`  
Execution authority: paper/shadow proposals only  
Thesis code: `REVENUE_BUYBACK_DIVERGENCE_V1`

Implementation state: the public fundamentals collector, immutable snapshots, universe-wide top-five
ranking, entry proposal path, deterioration evaluator, normalized-unit backtest position ledger,
per-strategy scorecard, and dashboard view are implemented. Deployment and stored production rows
remain blocked on the separate PostgreSQL storage recovery.

## Experimental isolation

This strategy intentionally implements only the method described in the supplied video transcript.
Additional CFIE research fields may be recorded, but they must not change this strategy's universe,
score, entry, hold, or exit decision. System-wide execution controls remain outside the strategy.

The following are explicitly **not signal gates** for this experiment: token emissions, unlocks,
FDV, liquidity, holder concentration, revenue-quality classifications, market regime, broad-market
risk, governance discretion, persistence requirements, and strategy-evidence promotion status.

## Hypothesis

A token can reprice upward when its protocol earns growing revenue, uses that revenue to buy its own
token, and the token's market value has not yet caught up with the revenue-funded buying pressure.
The trade exits when revenue or buybacks begin to decline.

## Mandatory universe qualifier

Before any ranking, both conditions must be true:

1. The token has an active buyback program.
2. The buybacks are funded by protocol revenue.

If either condition is false, the token is not researched by this strategy.

## Inputs

All values are point-in-time observations available at the evaluation time:

- current and immediately preceding 30-day protocol revenue;
- current and immediately preceding 30-day revenue-funded buybacks;
- circulating market capitalization;
- token price return over the aligned 30-day window; and
- protocol category for like-for-like valuation comparisons.

Point-in-time timestamp validation prevents look-ahead bias but is not an economic or safety filter.

## Derived values

- Revenue growth = `revenue_30d / prior_revenue_30d - 1`.
- Buyback growth = `buybacks_30d / prior_buybacks_30d - 1`.
- Gross annualized buyback yield = `12 * buybacks_30d / market_cap`.
- Revenue multiple = `market_cap / (12 * revenue_30d)`.
- Buyback multiple = `market_cap / (12 * buybacks_30d)`.
- Price lag = `price_return_bps - revenue_growth * 10,000`.

Annualization is a comparison convention, not a forecast.

## Entry and ranking

A token qualifies for entry when:

1. revenue is growing;
2. revenue-funded buybacks are growing;
3. the market-cap-to-annualized-buybacks multiple is below the configured experiment threshold; and
4. price has not already risen enough to erase the revenue-growth discrepancy.

Qualified tokens are ranked only by:

- revenue growth;
- gross buyback yield;
- buyback acceleration;
- category-relative buyback valuation; and
- price lag behind revenue growth.

The ranking weights and thresholds are versioned experiment parameters.

## Exit

A held paper position exits when either:

- the aligned revenue growth rate crosses the configured deterioration threshold; or
- the aligned buyback growth rate crosses the configured deterioration threshold.

No removed auxiliary filter may force or delay that exit.

## Research integrity

Backtests still use point-in-time data and report costs and reproducible results because those are
laboratory measurement requirements, not modifications to the strategy thesis. The transcript's
profit claim, sponsorship, and named examples are hypothesis-generation material rather than proof.

## Historical backfill contract

Historical observations can be exported from the public provider histories with an operator-reviewed
manifest:

`pnpm export:revenue-buyback-history -- --manifest docs/strategies/revenue-buyback-history-manifest.json --output artifacts/revenue-buyback-history.jsonl`

Start from `revenue-buyback-history-manifest.example.json`. Every mapping requires a documented
`programActiveFrom` timestamp; records before that date are excluded to avoid applying today's
buyback policy to the past. The exporter writes a `.provenance.json` sidecar containing input/output
hashes and known limitations. Provider histories can be revised, so this is reproducible research
input, not a perfect reconstruction of what was visible on every historical date.

Historical observations can then be imported as newline-delimited JSON with:

`pnpm fundamentals:revenue-buyback-history -- --input <workspace-relative-file.jsonl>`

Each line must contain one complete point-in-time fundamental record, including `observedAt`,
`tokenPriceUsd`, current/prior 30-day revenue and buybacks, circulating market cap, 30-day price
return, token identity, category, and the explicit buyback methodology. The importer rejects
malformed or duplicate identities and inserts records immutably. Obtaining a trustworthy historical
dataset is still required before a meaningful backtest can be reported.

The same JSONL file can be evaluated without opening the database:

`pnpm backtest:revenue-buyback -- --input artifacts/revenue-buyback-history.jsonl --output artifacts/revenue-buyback-walk-forward.json`

The walk-forward report freezes an early development segment, evaluates the later segment in time
order, ranks the complete universe at each timestamp, enters only the configured top N, applies the
strategy's revenue/buyback deterioration exits, and emits base/stressed cost scorecards plus a
deterministic replay hash.
