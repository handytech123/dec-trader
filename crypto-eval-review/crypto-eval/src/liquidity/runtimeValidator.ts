import { getLiquidityState } from './liquidityStates';

export function validateLiquiditySnapshot(
  snapshot: any,
  previousSnapshot: any | null,
  now: number,
  poolKey?: string
): { valid: boolean; reason?: string; warning?: string } {
  // Rule RV-1.1 - Missing Required Fields (core snapshot fields)
  const required = [
    "timestamp",
    "sellabilityScore",
    "sellImpactPct",
    "liquidityUsd"
  ];
  for (const field of required) {
    if (snapshot[field] === undefined || snapshot[field] === null) {
      return { valid: false, reason: `Missing field: ${field}` };
    }
  }
  
  // Pool key must be provided or derivable
  if (!poolKey && (!snapshot.chain || !snapshot.dex || !snapshot.pairAddress)) {
    return { valid: false, reason: "Missing pool identification" };
  }

  // Rule RV-1.2 - Impossible Value Ranges
  if (
    snapshot.sellabilityScore < 0 ||
    snapshot.sellabilityScore > 100 ||
    snapshot.sellImpactPct < 0 ||
    snapshot.liquidityUsd <= 0
  ) {
    return { valid: false, reason: "Invalid numeric range" };
  }

  // Rule RV-1.3 - Time Regression
  if (previousSnapshot && snapshot.timestamp < previousSnapshot.timestamp) {
    return { valid: false, reason: "Timestamp regression" };
  }

  // Rule RV-1.4 - Stale Snapshot (15 minutes)
  if (now - snapshot.timestamp > 15 * 60 * 1000) {
    return { valid: false, reason: "Stale snapshot" };
  }

  // Rule RV-1.5 - Large Liquidity Jump (>10x change)
  // Liquidity cycles DEPEND on large ON/OFF moves, so we must not blindly reject them.
  // If the state boundary also changes, allow with a warning.
  // If state does NOT change, reject as suspicious.
  if (previousSnapshot && previousSnapshot.liquidityUsd > 0) {
    const ratio = snapshot.liquidityUsd / previousSnapshot.liquidityUsd;
    if (ratio > 10 || ratio < 0.1) {
      const prevState = getLiquidityState(previousSnapshot.sellabilityScore ?? 0);
      const newState = getLiquidityState(snapshot.sellabilityScore);

      if (prevState !== newState) {
        // State boundary crossed — this is the core of the liquidity cycle pattern.
        // Allow but flag it.
        console.log(`[VALIDATION] Large liquidity jump allowed due to state change — ${poolKey || 'unknown'} (${prevState} → ${newState}, ratio: ${ratio.toFixed(1)}x)`);
        return { valid: true, warning: "Large liquidity jump with state change" };
      } else {
        // Same state, large jump — suspicious, reject.
        return { valid: false, reason: "Suspicious liquidity jump (same state)" };
      }
    }
  }

  return { valid: true };
}
