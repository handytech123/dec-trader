/**
 * Liquidity Cycle – Slice 5B: Dry-Run Execution Simulation
 * 
 * Purpose: Answer "If I had sold during SELLABLE windows, would I have had opportunities?"
 * 
 * Constraints:
 * - No swaps, no keys, no approvals, no price prediction
 * - Logging only, based on SELLABLE state transitions
 * - ISOLATED from 10x Gems (no shared logic)
 * - Keys by POOL (chain:dex:pairAddress), not symbol
 */

import * as fs from 'fs';
import * as path from 'path';
import { getLiquidityState, LIQUIDITY_CONFIG, type LiquidityState } from './liquidityStates';

const DRY_RUN_STATE_FILE = path.join(process.cwd(), 'src/state/dryRunState.json');

interface TokenDryRunState {
  symbol: string;
  currentState: LiquidityState;
  inSellWindow: boolean;
  windowEntryTimestamp: number | null;
  windowEntrySellability: number | null;
  peakSellability: number;
  opportunities: number;
  totalWindowDurationHours: number;
  lastWindowDurationHours: number | null;
  lastPeakSellability: number | null;
  lastStateChangeTimestamp: number;
  migrated?: boolean;
}

interface DryRunState {
  _migrationComplete?: boolean;
  [poolKey: string]: TokenDryRunState | boolean | undefined;
}

let cachedState: DryRunState | null = null;
let lastLoadTime = 0;
const CACHE_TTL_MS = 1000;

function loadDryRunState(): DryRunState {
  const now = Date.now();
  if (cachedState && (now - lastLoadTime) < CACHE_TTL_MS) {
    return cachedState;
  }
  
  try {
    if (fs.existsSync(DRY_RUN_STATE_FILE)) {
      const data = fs.readFileSync(DRY_RUN_STATE_FILE, 'utf-8');
      const raw = JSON.parse(data);
      
      if (raw._migrationComplete) {
        cachedState = raw;
        lastLoadTime = now;
        return raw as DryRunState;
      }
      
      const migrated: DryRunState = { _migrationComplete: true };
      for (const key of Object.keys(raw)) {
        if (key === '_migrationComplete') continue;
        
        const entry = raw[key];
        if (entry && typeof entry === 'object') {
          const symbol = entry.symbol || key;
          
          migrated[key] = {
            symbol,
            currentState: entry.currentState || 'ILLIQUID',
            inSellWindow: entry.inSellWindow || false,
            windowEntryTimestamp: entry.windowEntryTimestamp || null,
            windowEntrySellability: entry.windowEntrySellability || null,
            peakSellability: entry.peakSellability || 0,
            opportunities: entry.opportunities || 0,
            totalWindowDurationHours: entry.totalWindowDurationHours || 0,
            lastWindowDurationHours: entry.lastWindowDurationHours || null,
            lastPeakSellability: entry.lastPeakSellability || null,
            lastStateChangeTimestamp: entry.lastStateChangeTimestamp || Date.now() - (LIQUIDITY_CONFIG.minTimeBetweenStateChangesMs + 1000),
            migrated: true
          };
        } else {
          console.log(`[SIM] Warning: skipping unrecognized entry for key ${key}`);
        }
      }
      
      fs.writeFileSync(DRY_RUN_STATE_FILE, JSON.stringify(migrated, null, 2));
      console.log('[SIM] Migration complete - converted symbol keys to pool keys');
      
      cachedState = migrated;
      lastLoadTime = now;
      return cachedState;
    }
  } catch (error) {
    console.log('[SIM] Dry-run state file corrupted, starting fresh');
  }
  
  cachedState = { _migrationComplete: true };
  lastLoadTime = now;
  return cachedState;
}

function saveDryRunState(state: DryRunState): void {
  try {
    cachedState = state;
    lastLoadTime = Date.now();
    fs.writeFileSync(DRY_RUN_STATE_FILE, JSON.stringify(state, null, 2));
  } catch (error) {
    console.error('[SIM] Failed to save dry-run state:', error);
  }
}

function getDefaultTokenState(symbol: string): TokenDryRunState {
  return {
    symbol,
    currentState: 'ILLIQUID',
    inSellWindow: false,
    windowEntryTimestamp: null,
    windowEntrySellability: null,
    peakSellability: 0,
    opportunities: 0,
    totalWindowDurationHours: 0,
    lastWindowDurationHours: null,
    lastPeakSellability: null,
    lastStateChangeTimestamp: 0,
    migrated: true
  };
}

export function cleanupExpiredWindows(): number {
  const state = loadDryRunState();
  const now = Date.now();
  let expiredCount = 0;
  
  for (const poolKey of Object.keys(state)) {
    if (poolKey === '_migrationComplete') continue;
    
    const tokenState = state[poolKey] as TokenDryRunState | undefined;
    if (!tokenState || typeof tokenState === 'boolean') continue;
    
    if (tokenState.inSellWindow && tokenState.windowEntryTimestamp) {
      const windowDurationMs = now - tokenState.windowEntryTimestamp;
      
      if (windowDurationMs > LIQUIDITY_CONFIG.expiredWindowThresholdMs) {
        const durationHours = windowDurationMs / (1000 * 60 * 60);
        
        console.log(`[SIM] ⚠️ Window expired due to inactivity — ${tokenState.symbol} (${poolKey})`);
        console.log(`      Duration: ${durationHours.toFixed(1)}h (> 48h threshold)`);
        
        tokenState.inSellWindow = false;
        tokenState.windowEntryTimestamp = null;
        tokenState.windowEntrySellability = null;
        tokenState.peakSellability = 0;
        
        expiredCount++;
      }
    }
  }
  
  if (expiredCount > 0) {
    saveDryRunState(state);
    console.log(`[SIM] Cleaned up ${expiredCount} expired window(s)`);
  }
  
  return expiredCount;
}

export function processTokenForDryRun(
  poolKey: string,
  symbol: string,
  sellabilityScore: number,
  liquidityUsd: number
): void {
  const state = loadDryRunState();
  const now = Date.now();
  
  let tokenState = state[poolKey] as TokenDryRunState | undefined;
  if (!tokenState || typeof tokenState === 'boolean') {
    tokenState = getDefaultTokenState(symbol);
  }
  
  const newState = getLiquidityState(sellabilityScore);
  const prevState = tokenState.currentState;
  
  if (prevState !== newState) {
    const timeSinceLastChange = now - tokenState.lastStateChangeTimestamp;
    if (timeSinceLastChange < LIQUIDITY_CONFIG.minTimeBetweenStateChangesMs) {
      return;
    }
    tokenState.lastStateChangeTimestamp = now;
  }
  
  tokenState.symbol = symbol;
  
  if (prevState === 'ILLIQUID' && newState === 'SELLABLE') {
    const liqK = liquidityUsd >= 1_000_000 
      ? `$${(liquidityUsd / 1_000_000).toFixed(1)}M` 
      : `$${(liquidityUsd / 1_000).toFixed(0)}k`;
    
    console.log(`[SIM] 🟢 ENTER SELL WINDOW — ${symbol}`);
    console.log(`      Pool: ${poolKey}`);
    console.log(`      Sellability: ${sellabilityScore}`);
    console.log(`      Liquidity: ${liqK}`);
    
    tokenState.inSellWindow = true;
    tokenState.windowEntryTimestamp = now;
    tokenState.windowEntrySellability = sellabilityScore;
    tokenState.peakSellability = sellabilityScore;
  }
  
  if (tokenState.inSellWindow && sellabilityScore > tokenState.peakSellability) {
    tokenState.peakSellability = sellabilityScore;
  }
  
  if (prevState === 'SELLABLE' && newState === 'ILLIQUID') {
    const entryTime = tokenState.windowEntryTimestamp ?? now;
    const durationMs = now - entryTime;
    const durationHours = durationMs / (1000 * 60 * 60);
    
    const durationStr = durationHours < 1 
      ? `${Math.round(durationHours * 60)}m`
      : `${durationHours.toFixed(1)}h`;
    
    console.log(`[SIM] 🔴 EXIT SELL WINDOW — ${symbol}`);
    console.log(`      Pool: ${poolKey}`);
    console.log(`      Duration: ${durationStr}`);
    console.log(`      Peak sellability: ${tokenState.peakSellability}`);
    console.log(`      Simulated opportunity count: ${tokenState.opportunities + 1}`);
    
    tokenState.inSellWindow = false;
    tokenState.opportunities++;
    tokenState.totalWindowDurationHours += durationHours;
    tokenState.lastWindowDurationHours = durationHours;
    tokenState.lastPeakSellability = tokenState.peakSellability;
    tokenState.windowEntryTimestamp = null;
    tokenState.windowEntrySellability = null;
    tokenState.peakSellability = 0;
  }
  
  tokenState.currentState = newState;
  state[poolKey] = tokenState;
  saveDryRunState(state);
}

export function printDryRunSummary(): void {
  const state = loadDryRunState();
  const tokensWithOpportunities = Object.entries(state)
    .filter(([key, s]) => key !== '_migrationComplete' && typeof s !== 'boolean' && (s as TokenDryRunState).opportunities > 0)
    .sort((a, b) => ((b[1] as TokenDryRunState).opportunities) - ((a[1] as TokenDryRunState).opportunities));
  
  console.log('\n=== DRY-RUN SUMMARY ===');
  
  if (tokensWithOpportunities.length === 0) {
    console.log('(no simulated opportunities yet)');
  } else {
    for (const [poolKey, ts] of tokensWithOpportunities) {
      const tokenState = ts as TokenDryRunState;
      const avgWindow = tokenState.opportunities > 0
        ? (tokenState.totalWindowDurationHours / tokenState.opportunities).toFixed(1)
        : '0';
      console.log(`${tokenState.symbol} (${poolKey}) — opportunities: ${tokenState.opportunities} — avg window: ${avgWindow}h`);
    }
  }
  
  console.log('');
}

export function getDryRunStats(): Array<{
  poolKey: string;
  symbol: string;
  opportunities: number;
  avgWindowHours: number;
  lastWindowHours: number | null;
  lastPeakSellability: number | null;
}> {
  const state = loadDryRunState();
  return Object.entries(state)
    .filter(([key, s]) => key !== '_migrationComplete' && typeof s !== 'boolean' && (s as TokenDryRunState).opportunities > 0)
    .map(([poolKey, s]) => {
      const ts = s as TokenDryRunState;
      return {
        poolKey,
        symbol: ts.symbol,
        opportunities: ts.opportunities,
        avgWindowHours: ts.opportunities > 0 ? ts.totalWindowDurationHours / ts.opportunities : 0,
        lastWindowHours: ts.lastWindowDurationHours,
        lastPeakSellability: ts.lastPeakSellability
      };
    })
    .sort((a, b) => b.opportunities - a.opportunities);
}

cleanupExpiredWindows();
