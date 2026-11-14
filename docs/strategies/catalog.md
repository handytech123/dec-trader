# CFIE research strategy catalog

This is the authoritative count of implemented trading-strategy experiments. Automated test cases
are not strategies, and the no-trade baseline is a control rather than a trading strategy.

|   # | Strategy                     | Version | Experiment data                 | Runtime state                         |
| --: | ---------------------------- | ------- | ------------------------------- | ------------------------------------- |
|   1 | Response failure             | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   2 | Flow-confirmed momentum      | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   3 | Post-flow continuation       | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   4 | Post-flow reversal           | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   5 | Liquidity-confirmed breakout | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   6 | Cross-venue dislocation      | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   7 | Flow-aware mean reversion    | 2       | CFIE market snapshot v2         | Registered and bridged                |
|   8 | Revenue–buyback divergence   | 1       | Revenue/buyback fundamentals v1 | Feed/ranking wired; awaits deployment |

Control: `NO_TRADE_BASELINE` version 1.

Every row has a distinct strategy/version identity, module key, and deterministic experiment ID.
Results therefore remain separate unless a future, separately registered ensemble explicitly
combines them. Shared source data, cost models, and reporting code do not merge the experiments.

The revenue–buyback experiment is intentionally not fed the generic SOL snapshot. It requires an
active revenue-funded buyback flag, aligned current/prior 30-day revenue and buybacks, circulating
market cap, 30-day price return, observation timestamp, and candidate Solana mint. If those fields
are absent, it emits no proposal. This prevents missing fundamentals from being interpreted as a
valid negative or from testing a different strategy by accident.
