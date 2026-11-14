/**
 * Liquidity State Thresholds - Centralized Configuration
 * 
 * Purpose: Single source of truth for liquidity state definitions
 * 
 * Constraints:
 * - Only used inside liquidity engine files
 * - NOT shared with 10x Gems or scoring systems
 */

export const LIQUIDITY_STATES = {
  SELLABLE: {
    minSellability: 70
  },
  TRANSITION: {
    minSellability: 30,
    maxSellability: 69
  },
  ILLIQUID: {
    maxSellability: 29
  }
} as const;

export const LIQUIDITY_CONFIG = {
  minTimeBetweenStateChangesMs: 30 * 60 * 1000,
  expiredWindowThresholdMs: 48 * 60 * 60 * 1000,
  maxEntriesPerPool: 100
} as const;

export type LiquidityState = 'ILLIQUID' | 'TRANSITION' | 'SELLABLE';

export function getLiquidityState(sellabilityScore: number): LiquidityState {
  if (sellabilityScore >= LIQUIDITY_STATES.SELLABLE.minSellability) return 'SELLABLE';
  if (sellabilityScore >= LIQUIDITY_STATES.TRANSITION.minSellability) return 'TRANSITION';
  return 'ILLIQUID';
}

export function generatePoolKey(chain: string, dex: string, pairAddress: string): string {
  return `${chain}:${dex}:${pairAddress}`;
}
