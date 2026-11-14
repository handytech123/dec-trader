/**
 * Liquidity Cycle – Slice 2: Sellability Scoring
 * 
 * Purpose: Turn "How bad would it hurt to sell?" into a 0-100 score
 * 
 * Constraints:
 * - No trading, no persistence, no threshold changes
 * - Console output only
 * - Additive only - does not modify existing scoring
 * 
 * Interpretation:
 * - Low sellability score = hard to sell = interesting (illiquid)
 * - High sellability score = easy to sell = boring (liquid)
 */

/**
 * Calculate sellability score from sell impact percentage
 * 
 * @param sellImpactPct - The percentage impact of selling $10k
 * @returns sellabilityScore - 0 to 100 (higher = easier to sell)
 */
export function calculateSellabilityScore(sellImpactPct: number): number {
  if (sellImpactPct <= 5) return 95;   // very liquid, boring
  if (sellImpactPct <= 10) return 80;
  if (sellImpactPct <= 20) return 60;
  if (sellImpactPct <= 30) return 40;
  if (sellImpactPct <= 50) return 20;
  return 5;                             // brutal to sell, interesting
}
