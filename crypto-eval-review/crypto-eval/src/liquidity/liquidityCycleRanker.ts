/**
 * Liquidity Cycle – Slice 4: Candidate Extraction
 * 
 * Purpose: Identify tokens that have PROVEN they cycle liquidity
 * 
 * Constraints:
 * - Pure read from liquidityHistory.json
 * - No mutation, no side effects
 * - Console output only
 * - Do NOT loosen cycle rules or force candidates
 * - ISOLATED from 10x Gems (no shared logic)
 * - Uses pool-based keys (chain:dex:pairAddress)
 */

import * as fs from 'fs';
import * as path from 'path';
import { getLiquidityState, type LiquidityState } from './liquidityStates';

const HISTORY_FILE = path.join(process.cwd(), 'src/state/liquidityHistory.json');

interface LiquiditySnapshot {
  timestamp: number;
  sellabilityScore: number;
  sellImpactPct: number;
  liquidityUsd: number;
}

interface PoolData {
  symbol: string;
  lastStateChangeTimestamp?: number;
  history: LiquiditySnapshot[];
  snapshots?: LiquiditySnapshot[];
}

interface LiquidityHistory {
  [poolKey: string]: PoolData | LiquiditySnapshot[];
}

export interface CycleCandidate {
  poolKey: string;
  symbol: string;
  cycleCount: number;
  averageDaysBetweenCycles: number | null;
  latestSellabilityScore: number;
  cycleScore: number;
  historyLength: number;
}

function loadHistory(): LiquidityHistory {
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.log('[RANKER] History file not found or corrupted');
  }
  return {};
}

function getSnapshots(data: PoolData | LiquiditySnapshot[]): LiquiditySnapshot[] {
  if (Array.isArray(data)) {
    return data;
  }
  return data.history || data.snapshots || [];
}

function getSymbol(poolKey: string, data: PoolData | LiquiditySnapshot[]): string {
  if (Array.isArray(data)) {
    if (poolKey.includes(':')) {
      const parts = poolKey.split(':');
      return parts[parts.length - 1] || poolKey;
    }
    return poolKey;
  }
  return data.symbol || extractSymbolFromKey(poolKey);
}

function extractSymbolFromKey(poolKey: string): string {
  if (poolKey.includes(':')) {
    const parts = poolKey.split(':');
    return parts[parts.length - 1] || poolKey;
  }
  return poolKey;
}

function detectCyclesForToken(snapshots: LiquiditySnapshot[]): {
  cycleCount: number;
  averageDaysBetweenCycles: number | null;
} {
  if (snapshots.length < 3) {
    return { cycleCount: 0, averageDaysBetweenCycles: null };
  }
  
  const states = snapshots.map(s => getLiquidityState(s.sellabilityScore));
  const timestamps = snapshots.map(s => s.timestamp);
  
  let cycleCount = 0;
  const cycleCompletionTimes: number[] = [];
  
  let i = 0;
  while (i < states.length) {
    if (states[i] === 'ILLIQUID') {
      let j = i + 1;
      while (j < states.length && states[j] === 'ILLIQUID') j++;
      
      if (j < states.length && states[j] === 'SELLABLE') {
        let k = j + 1;
        while (k < states.length && states[k] === 'SELLABLE') k++;
        
        if (k < states.length && states[k] === 'ILLIQUID') {
          cycleCount++;
          cycleCompletionTimes.push(timestamps[k]);
          i = k;
          continue;
        }
      }
    }
    i++;
  }
  
  let averageDaysBetweenCycles: number | null = null;
  if (cycleCompletionTimes.length >= 2) {
    const intervals: number[] = [];
    for (let i = 1; i < cycleCompletionTimes.length; i++) {
      const daysBetween = (cycleCompletionTimes[i] - cycleCompletionTimes[i-1]) / 86400000;
      intervals.push(daysBetween);
    }
    averageDaysBetweenCycles = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  } else if (cycleCompletionTimes.length === 1 && snapshots.length >= 2) {
    const firstTimestamp = snapshots[0].timestamp;
    averageDaysBetweenCycles = (cycleCompletionTimes[0] - firstTimestamp) / 86400000;
  }
  
  return { cycleCount, averageDaysBetweenCycles };
}

function calculateCycleScore(
  cycleCount: number,
  averageDaysBetweenCycles: number | null,
  latestSellabilityScore: number
): number {
  const avgDays = averageDaysBetweenCycles ?? 30;
  return (cycleCount * 50) + Math.max(0, 30 - avgDays) - latestSellabilityScore;
}

export function getLiquidityCycleCandidates(): CycleCandidate[] {
  const history = loadHistory();
  const candidates: CycleCandidate[] = [];
  
  for (const [poolKey, data] of Object.entries(history)) {
    if (poolKey === '_migrationComplete' || typeof data === 'boolean') continue;
    if (!data || typeof data !== 'object') continue;
    
    const snapshots = getSnapshots(data);
    const symbol = getSymbol(poolKey, data);
    
    if (snapshots.length < 3) continue;
    
    const { cycleCount, averageDaysBetweenCycles } = detectCyclesForToken(snapshots);
    
    if (cycleCount < 1) continue;
    
    const latestSnapshot = snapshots[snapshots.length - 1];
    const latestSellabilityScore = latestSnapshot.sellabilityScore;
    
    const cycleScore = calculateCycleScore(
      cycleCount,
      averageDaysBetweenCycles,
      latestSellabilityScore
    );
    
    candidates.push({
      poolKey,
      symbol,
      cycleCount,
      averageDaysBetweenCycles,
      latestSellabilityScore,
      cycleScore,
      historyLength: snapshots.length
    });
  }
  
  return candidates.sort((a, b) => b.cycleScore - a.cycleScore);
}

export function printLiquidityCycleCandidates(): void {
  console.log('\n=== LIQUIDITY CYCLE CANDIDATES ===');
  
  const candidates = getLiquidityCycleCandidates();
  
  if (candidates.length === 0) {
    console.log('(none detected yet)');
    console.log('Reason: no pool has completed a full liquidity cycle');
    console.log('');
    return;
  }
  
  candidates.forEach((candidate, index) => {
    const avgRefill = candidate.averageDaysBetweenCycles 
      ? `${candidate.averageDaysBetweenCycles.toFixed(1)} days`
      : 'n/a';
    
    console.log(`${index + 1}. ${candidate.symbol} (${candidate.poolKey})`);
    console.log(`   cycles: ${candidate.cycleCount}`);
    console.log(`   avg refill: ${avgRefill}`);
    console.log(`   current sellability: ${candidate.latestSellabilityScore}`);
    console.log(`   cycle score: ${candidate.cycleScore.toFixed(0)}`);
  });
  
  console.log('');
}

export function scanLiquidityCycles(): void {
  printLiquidityCycleCandidates();
}
