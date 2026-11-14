# CryptoScore / Liquidity Engine — Source Trust Model

## Tier 1 — On-Chain / Pool-Level Truth (Highest Trust)
Examples:
- DEX pair reserves
- LP balances
- Swap events
- Pair contracts

Properties:
- Objective
- Verifiable
- Cannot fabricate data
- May lag slightly

Usage:
- Liquidity calculations
- Sellability estimation
- Cycle detection
- Dry-run simulation

Trust posture:
"Assume correct, tolerate lag"

---

## Tier 2 — DEX Indexers / Subgraphs (Medium-High Trust)
Examples:
- PancakeSwap subgraph
- Raydium APIs
- Meteora endpoints

Properties:
- Directionally accurate
- Subject to indexing delay
- Occasional partial outages

Usage:
- Trend analysis
- Snapshot history
- UI display

Trust posture:
"Assume directionally correct, never exact"

---

## Tier 3 — Aggregators (Lowest Trust)
Examples:
- CoinMarketCap
- CoinGecko
- Aggregated volume metrics

Properties:
- Averaged across venues
- Liquidity often overstated
- Mid-price ≠ executable price

Usage:
- Discovery
- Human context only

Never use for:
- Sellability
- Execution assumptions
- Liquidity decisions

Trust posture:
"Useful hints, never truth"

---

## Metric Sensitivity Classification

### High Sensitivity (Handle Conservatively)
- Exact sell impact %
- Short-term liquidity changes
- Intra-day sell windows

Mitigation:
- Use thresholds
- Require repetition
- Never act on a single snapshot

---

### Moderate Sensitivity
- Sellability score
- Liquidity USD
- Volume deltas

Mitigation:
- Classify states instead of exact values
- Use time-based confirmation

---

### Low Sensitivity (Most Robust)
- Cycle count
- State transitions
- Cycle maturity
- Absence of signal

These metrics improve with time and repetition.

---

## Minimum Source-Quality Rules

Rule 1:
No state transition may be derived from a single snapshot.

Rule 2:
Execution (if ever added) must require Tier-1 confirmation.

Rule 3:
Repetition > magnitude.
Small repeated changes outweigh large isolated spikes.

Rule 4:
"No signal" is always a valid outcome.

Rule 5:
All snapshots should record source context when feasible.
