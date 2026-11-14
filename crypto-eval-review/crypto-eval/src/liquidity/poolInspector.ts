/**
 * Liquidity Pool Inspector - Slice 1 + Slice 2
 * 
 * Purpose: Answer "If I tried to sell this coin right now, how bad would it hurt?"
 * 
 * Constraints:
 * - READ-ONLY blockchain calls only
 * - No trading, no private keys
 * - No scoring changes
 * - Console output only
 * - ISOLATED from 10x Gems (no shared logic)
 */

import { calculateSellabilityScore } from "../scoring/liquiditySellability";
import { processLiquidityForCycles } from "../state/liquidityCycles";
import { processTokenForDryRun } from "./dryRunSimulator";
import { generatePoolKey } from "./liquidityStates";

// Fixed sell amount for impact calculation - simulates selling $10k worth
const SELL_AMOUNT_USD = 10_000;

export interface LiquiditySnapshot {
  dex: string;
  pairAddress: string | null;
  chain: string;
  poolKey: string;
  symbol: string;
  tokenReserve: number;
  baseReserve: number;
  baseAsset: string;
  estimatedSellImpactPct: number;
  liquidityUsd: number;
  priceUsd: number;
  sellAmountUsd: number;
  error?: string;
}

interface DexScreenerPair {
  chainId: string;
  dexId: string;
  pairAddress: string;
  baseToken: { address: string; symbol: string };
  quoteToken: { address: string; symbol: string };
  liquidity?: { usd: number; base: number; quote: number };
  priceUsd?: string;
  volume?: { h24: number };
}

const DEX_SCREENER_API = "https://api.dexscreener.com/latest/dex";

/**
 * Inspect liquidity pool for a token using DEXScreener API
 * Works across multiple chains and DEXes (PancakeSwap, Uniswap, etc.)
 */
export async function inspectLiquidityPool(
  tokenAddressOrSymbol: string,
  chain: string = "bsc"
): Promise<LiquiditySnapshot> {
  try {
    // Try to find the token's primary trading pair via DEXScreener
    const searchUrl = `${DEX_SCREENER_API}/search?q=${encodeURIComponent(tokenAddressOrSymbol)}`;
    
    const response = await fetch(searchUrl, {
      headers: { 'Accept': 'application/json' }
    });
    
    if (!response.ok) {
      return createErrorSnapshot(`DEXScreener API error: ${response.status}`);
    }
    
    const data = await response.json();
    const pairs: DexScreenerPair[] = data.pairs || [];
    
    if (pairs.length === 0) {
      return createErrorSnapshot("No trading pairs found");
    }
    
    // Find the best pair (highest liquidity, prefer specified chain)
    const sortedPairs = pairs
      .filter(p => p.liquidity?.usd && p.liquidity.usd > 0)
      .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
    
    // Prefer pairs on specified chain, fall back to any chain
    const bestPair = sortedPairs.find(p => p.chainId === chain) || sortedPairs[0];
    
    if (!bestPair) {
      return createErrorSnapshot("No liquid pairs found");
    }
    
    const liquidity = bestPair.liquidity || { usd: 0, base: 0, quote: 0 };
    const tokenReserve = liquidity.base || 0;
    const baseReserve = liquidity.quote || 0;
    const liquidityUsd = liquidity.usd || 0;
    const priceUsd = parseFloat(bestPair.priceUsd || "0");
    const dex = bestPair.dexId || "unknown";
    const pairAddr = bestPair.pairAddress || "unknown";
    const chainId = bestPair.chainId || chain;
    const symbol = bestPair.baseToken?.symbol || tokenAddressOrSymbol;
    
    // Generate pool-based key (FIX 1: key by pool, not symbol)
    const poolKey = generatePoolKey(chainId, dex, pairAddr);
    
    // Calculate sell impact for a FIXED $10k sell
    // This shows real variance: $10k into $20k pool = massive impact, $10k into $10M pool = tiny
    const estimatedSellImpactPct = calculateSellImpactForUsdAmount(
      liquidityUsd,
      SELL_AMOUNT_USD
    );
    
    return {
      dex,
      pairAddress: pairAddr,
      chain: chainId,
      poolKey,
      symbol,
      tokenReserve,
      baseReserve,
      baseAsset: bestPair.quoteToken?.symbol || "UNKNOWN",
      estimatedSellImpactPct,
      liquidityUsd,
      priceUsd,
      sellAmountUsd: SELL_AMOUNT_USD
    };
    
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return createErrorSnapshot(message);
  }
}

/**
 * Calculate price impact for selling a FIXED USD amount into the pool
 * 
 * For constant product AMM (x * y = k):
 * - Selling into pool with liquidity L (total USD value)
 * - The pool has L/2 on each side (50/50 balance assumption)
 * - Selling S dollars worth moves the price
 * 
 * Simplified formula for price impact:
 * impact ≈ S / (L/2 + S) for constant product AMM
 * 
 * This shows real variance:
 * - $10k sell into $20k pool = 10000 / (10000 + 10000) = 50% impact
 * - $10k sell into $100k pool = 10000 / (50000 + 10000) = 16.7% impact
 * - $10k sell into $10M pool = 10000 / (5000000 + 10000) = 0.2% impact
 */
function calculateSellImpactForUsdAmount(
  liquidityUsd: number,
  sellAmountUsd: number
): number {
  if (liquidityUsd <= 0 || sellAmountUsd <= 0) {
    return 100; // Maximum impact if no liquidity
  }
  
  // In a 50/50 AMM pool, each side has half the liquidity
  const halfLiquidity = liquidityUsd / 2;
  
  // Price impact using constant product formula approximation
  // This is the percentage of value lost due to slippage
  const impact = (sellAmountUsd / (halfLiquidity + sellAmountUsd)) * 100;
  
  return Math.max(0, Math.min(100, impact));
}

function createErrorSnapshot(error: string): LiquiditySnapshot {
  return {
    dex: "unknown",
    pairAddress: null,
    chain: "unknown",
    poolKey: "unknown:unknown:unknown",
    symbol: "UNKNOWN",
    tokenReserve: 0,
    baseReserve: 0,
    baseAsset: "UNKNOWN",
    estimatedSellImpactPct: 100,
    liquidityUsd: 0,
    priceUsd: 0,
    sellAmountUsd: SELL_AMOUNT_USD,
    error
  };
}

/**
 * Batch inspect multiple tokens for liquidity
 */
export async function batchInspectLiquidity(
  tokens: Array<{ symbol: string; address?: string }>,
  chain: string = "bsc"
): Promise<Map<string, LiquiditySnapshot>> {
  const results = new Map<string, LiquiditySnapshot>();
  
  // Process in batches to avoid rate limiting
  const batchSize = 5;
  for (let i = 0; i < tokens.length; i += batchSize) {
    const batch = tokens.slice(i, i + batchSize);
    
    const promises = batch.map(async (token) => {
      const identifier = token.address || token.symbol;
      const snapshot = await inspectLiquidityPool(identifier, chain);
      return { symbol: token.symbol, snapshot };
    });
    
    const batchResults = await Promise.all(promises);
    batchResults.forEach(({ symbol, snapshot }) => {
      results.set(symbol, snapshot);
    });
    
    // Small delay between batches
    if (i + batchSize < tokens.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }
  
  return results;
}

/**
 * Log liquidity snapshot to console (Slice 1 + Slice 2 + Slice 3)
 * Uses pool-based keying for proper isolation
 */
export function logLiquiditySnapshot(symbol: string, snapshot: LiquiditySnapshot): void {
  if (snapshot.error) {
    console.log(`[LIQUIDITY] ${symbol} | Error: ${snapshot.error}`);
  } else {
    const impact = snapshot.estimatedSellImpactPct.toFixed(1);
    const sellability = calculateSellabilityScore(snapshot.estimatedSellImpactPct);
    const liqK = snapshot.liquidityUsd >= 1_000_000 
      ? `$${(snapshot.liquidityUsd / 1_000_000).toFixed(1)}M` 
      : `$${(snapshot.liquidityUsd / 1_000).toFixed(0)}k`;
    
    // Visual indicator based on sellability (low = interesting, high = boring)
    let indicator = '🟢';
    if (sellability <= 20) indicator = '🔴';
    else if (sellability <= 60) indicator = '🟡';
    
    console.log(
      `[LIQUIDITY] ${indicator} ${symbol.padEnd(8)} | Impact: ${impact.padStart(5)}% | Sellability: ${String(sellability).padStart(2)} | Liq: ${liqK.padStart(8)} | ${snapshot.dex}`
    );
    
    // Slice 3: Append to history and detect cycles (pool-keyed)
    processLiquidityForCycles(
      snapshot.poolKey,
      snapshot.symbol,
      sellability,
      snapshot.estimatedSellImpactPct,
      snapshot.liquidityUsd
    );
    
    // Slice 5B: Dry-run simulation - track SELLABLE window transitions (pool-keyed)
    processTokenForDryRun(snapshot.poolKey, snapshot.symbol, sellability, snapshot.liquidityUsd);
  }
}
