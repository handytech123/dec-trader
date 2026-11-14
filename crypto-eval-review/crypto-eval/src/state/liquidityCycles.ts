/**
 * Liquidity Cycle – Slice 3: Cycle Memory & Detection
 * 
 * Purpose: Detect liquidity cycles - when a coin goes from
 * hard-to-sell → easier-to-sell → hard-to-sell again
 * 
 * Constraints:
 * - No trading, no bots, no scoring changes
 * - Lightweight JSON only, append-only history
 * - Console output only
 * - ISOLATED from 10x Gems (no shared logic)
 * - Keys by POOL (chain:dex:pairAddress), not symbol
 */

import * as fs from 'fs';
import * as path from 'path';
import { getLiquidityState, LIQUIDITY_CONFIG, type LiquidityState } from '../liquidity/liquidityStates';
import { validateLiquiditySnapshot } from '../liquidity/runtimeValidator';

const HISTORY_FILE = path.join(process.cwd(), 'src/state/liquidityHistory.json');

interface LiquiditySnapshot {
  timestamp: number;
  sellabilityScore: number;
  sellImpactPct: number;
  liquidityUsd: number;
  validationWarning?: string;
}

interface PoolData {
  symbol: string;
  lastStateChangeTimestamp: number;
  migrated: boolean;
  history: LiquiditySnapshot[];
}

interface LiquidityHistory {
  _migrationComplete?: boolean;
  [poolKey: string]: PoolData | boolean | undefined;
}

let cachedHistory: LiquidityHistory | null = null;
let lastLoadTime = 0;
const CACHE_TTL_MS = 1000;

function loadHistory(): LiquidityHistory {
  const now = Date.now();
  if (cachedHistory && (now - lastLoadTime) < CACHE_TTL_MS) {
    return cachedHistory;
  }
  
  try {
    if (fs.existsSync(HISTORY_FILE)) {
      const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
      const raw = JSON.parse(data);
      
      if (raw._migrationComplete) {
        cachedHistory = raw;
        lastLoadTime = now;
        return cachedHistory;
      }
      
      const migrated: LiquidityHistory = { _migrationComplete: true };
      for (const key of Object.keys(raw)) {
        if (key === '_migrationComplete') continue;
        
        const entry = raw[key];
        if (Array.isArray(entry)) {
          const lastTs = entry.length > 0 ? entry[entry.length - 1].timestamp || 0 : 0;
          migrated[key] = {
            symbol: key,
            lastStateChangeTimestamp: lastTs || Date.now() - (LIQUIDITY_CONFIG.minTimeBetweenStateChangesMs + 1000),
            migrated: true,
            history: entry
          };
        } else if (entry && typeof entry === 'object') {
          const history = entry.history || entry.snapshots || [];
          const historyArr = Array.isArray(history) ? history : [];
          const lastTs = historyArr.length > 0 ? historyArr[historyArr.length - 1].timestamp || 0 : 0;
          migrated[key] = {
            symbol: entry.symbol || key,
            lastStateChangeTimestamp: entry.lastStateChangeTimestamp || lastTs || Date.now() - (LIQUIDITY_CONFIG.minTimeBetweenStateChangesMs + 1000),
            migrated: true,
            history: historyArr
          };
        } else {
          console.log(`[CYCLE] Warning: skipping unrecognized entry for key ${key}`);
        }
      }
      
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(migrated, null, 2));
      console.log('[CYCLE] Migration complete - converted symbol keys to pool keys');
      
      cachedHistory = migrated;
      lastLoadTime = now;
      return cachedHistory;
    }
  } catch (error) {
    console.log('[CYCLE] History file corrupted, starting fresh');
  }
  
  cachedHistory = { _migrationComplete: true };
  lastLoadTime = now;
  return cachedHistory;
}

function saveHistory(history: LiquidityHistory): void {
  try {
    cachedHistory = history;
    lastLoadTime = Date.now();
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error('[CYCLE] Failed to save history:', error);
  }
}

export function appendLiquiditySnapshot(
  poolKey: string,
  symbol: string,
  sellabilityScore: number,
  sellImpactPct: number,
  liquidityUsd: number
): boolean {
  const history = loadHistory();
  const now = Date.now();
  
  let poolData = history[poolKey] as PoolData | undefined;
  if (!poolData || typeof poolData === 'boolean') {
    poolData = {
      symbol,
      lastStateChangeTimestamp: 0,
      migrated: true,
      history: []
    };
  }
  
  const prevSnapshots = poolData.history;
  const prevScore = prevSnapshots.length > 0 ? prevSnapshots[prevSnapshots.length - 1].sellabilityScore : 0;
  const prevState = getLiquidityState(prevScore);
  const newState = getLiquidityState(sellabilityScore);
  
  if (prevState !== newState) {
    const timeSinceLastChange = now - poolData.lastStateChangeTimestamp;
    if (timeSinceLastChange < LIQUIDITY_CONFIG.minTimeBetweenStateChangesMs) {
      console.log(`[CYCLE] Ignoring state change for ${symbol} (${poolKey}) - too soon (${Math.round(timeSinceLastChange / 60000)}m < 30m threshold)`);
      return false;
    }
    poolData.lastStateChangeTimestamp = now;
  }
  
  const snapshot: LiquiditySnapshot = {
    timestamp: now,
    sellabilityScore,
    sellImpactPct,
    liquidityUsd
  };
  
  // Runtime validation (Slice RV-1 / 10B)
  const previousSnapshot = prevSnapshots.length > 0 ? prevSnapshots[prevSnapshots.length - 1] : null;
  const validationResult = validateLiquiditySnapshot(snapshot, previousSnapshot, now, poolKey);
  if (!validationResult.valid) {
    console.warn(`[VALIDATION] Snapshot rejected for ${symbol} (${poolKey}): ${validationResult.reason}`);
    return false;
  }

  // Preserve validation warning in snapshot if one was issued (Slice 10B Part F)
  if (validationResult.warning) {
    snapshot.validationWarning = validationResult.warning;
  }

  poolData.history.push(snapshot);
  poolData.symbol = symbol;
  
  if (poolData.history.length > LIQUIDITY_CONFIG.maxEntriesPerPool) {
    poolData.history = poolData.history.slice(-LIQUIDITY_CONFIG.maxEntriesPerPool);
  }
  
  history[poolKey] = poolData;
  saveHistory(history);
  return true;
}

function detectCycles(snapshots: LiquiditySnapshot[]): { cycleCount: number; lastCycleCompletedAt: number | null; averageDaysBetweenCycles: number | null } {
  if (snapshots.length < 3) {
    return { cycleCount: 0, lastCycleCompletedAt: null, averageDaysBetweenCycles: null };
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
  }
  
  return {
    cycleCount,
    lastCycleCompletedAt: cycleCompletionTimes.length > 0 ? cycleCompletionTimes[cycleCompletionTimes.length - 1] : null,
    averageDaysBetweenCycles
  };
}

export function getCycleMetrics(poolKey: string): { cycleCount: number; lastCycleCompletedAt: number | null; averageDaysBetweenCycles: number | null } {
  const history = loadHistory();
  const poolData = history[poolKey] as PoolData | undefined;
  const snapshots = poolData?.history || [];
  return detectCycles(snapshots);
}

export function logCycleInsight(poolKey: string, symbol: string): void {
  const metrics = getCycleMetrics(poolKey);
  
  if (metrics.cycleCount === 0) {
    console.log(`[CYCLE] ${symbol.padEnd(8)} | cycles: 0`);
  } else {
    let daysSinceLast = 'n/a';
    if (metrics.lastCycleCompletedAt) {
      const days = Math.floor((Date.now() - metrics.lastCycleCompletedAt) / 86400000);
      daysSinceLast = `${days} days ago`;
    }
    
    const avgRefill = metrics.averageDaysBetweenCycles 
      ? `${metrics.averageDaysBetweenCycles.toFixed(1)} days`
      : 'n/a';
    
    console.log(
      `[CYCLE] ${symbol.padEnd(8)} | cycles: ${metrics.cycleCount} | avg refill: ${avgRefill} | last: ${daysSinceLast}`
    );
  }
}

export function processLiquidityForCycles(
  poolKey: string,
  symbol: string,
  sellabilityScore: number,
  sellImpactPct: number,
  liquidityUsd: number
): void {
  const accepted = appendLiquiditySnapshot(poolKey, symbol, sellabilityScore, sellImpactPct, liquidityUsd);
  if (accepted) {
    logCycleInsight(poolKey, symbol);
  }
}
