/**
 * Liquidity Cycle – Slice 5A: Cycle Alerts
 * 
 * Purpose: Automatically notify when a coin completes a REAL liquidity cycle
 * 
 * Constraints:
 * - No trading, no scoring changes
 * - Read-only, one alert per cycle increment
 * - ISOLATED from 10x Gems (no shared logic)
 * - Keys by POOL (chain:dex:pairAddress), not symbol
 */

import * as fs from 'fs';
import * as path from 'path';

const ALERT_STATE_FILE = path.join(process.cwd(), 'src/state/cycleAlertState.json');

interface PoolAlertState {
  symbol: string;
  lastAlertedCycleCount: number;
  lastAlertTimestamp: number;
  migrated?: boolean;
}

interface AlertState {
  _migrationComplete?: boolean;
  [poolKey: string]: PoolAlertState | boolean | undefined;
}

let cachedState: AlertState | null = null;
let lastLoadTime = 0;
const CACHE_TTL_MS = 1000;

function loadAlertState(): AlertState {
  const now = Date.now();
  if (cachedState && (now - lastLoadTime) < CACHE_TTL_MS) {
    return cachedState;
  }
  
  try {
    if (fs.existsSync(ALERT_STATE_FILE)) {
      const data = fs.readFileSync(ALERT_STATE_FILE, 'utf-8');
      const raw = JSON.parse(data);
      
      if (raw._migrationComplete) {
        cachedState = raw;
        lastLoadTime = now;
        return raw as AlertState;
      }
      
      const migrated: AlertState = { _migrationComplete: true };
      for (const key of Object.keys(raw)) {
        if (key === '_migrationComplete') continue;
        
        const entry = raw[key];
        if (entry && typeof entry === 'object') {
          const symbol = entry.symbol || key;
          
          migrated[key] = {
            symbol,
            lastAlertedCycleCount: entry.lastAlertedCycleCount || 0,
            lastAlertTimestamp: entry.lastAlertTimestamp || Date.now(),
            migrated: true
          };
        } else {
          console.log(`[ALERT] Warning: skipping unrecognized entry for key ${key}`);
        }
      }
      
      fs.writeFileSync(ALERT_STATE_FILE, JSON.stringify(migrated, null, 2));
      console.log('[ALERT] Migration complete - converted symbol keys to pool keys');
      
      cachedState = migrated;
      lastLoadTime = now;
      return cachedState;
    }
  } catch (error) {
    console.log('[ALERT] Alert state file corrupted, starting fresh');
  }
  
  cachedState = { _migrationComplete: true };
  lastLoadTime = now;
  return cachedState;
}

function saveAlertState(state: AlertState): void {
  try {
    cachedState = state;
    lastLoadTime = Date.now();
    fs.writeFileSync(ALERT_STATE_FILE, JSON.stringify(state, null, 2));
  } catch (error) {
    console.error('[ALERT] Failed to save alert state:', error);
  }
}

export interface CycleAlertData {
  poolKey: string;
  symbol: string;
  cycleCount: number;
  averageDaysBetweenCycles: number | null;
  currentSellability: number;
}

export function checkAndFireCycleAlert(data: CycleAlertData): boolean {
  const state = loadAlertState();
  const poolState = state[data.poolKey] as PoolAlertState | undefined;
  const lastAlertedCount = poolState?.lastAlertedCycleCount ?? 0;
  
  if (data.cycleCount > lastAlertedCount) {
    const avgRefill = data.averageDaysBetweenCycles 
      ? `${data.averageDaysBetweenCycles.toFixed(1)} days`
      : 'n/a';
    
    console.log('\n🚨 LIQUIDITY CYCLE COMPLETED');
    console.log(`Token: ${data.symbol}`);
    console.log(`Pool: ${data.poolKey}`);
    console.log(`Cycles: ${data.cycleCount}`);
    console.log(`Avg refill: ${avgRefill}`);
    console.log(`Current sellability: ${data.currentSellability}`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
    console.log('');
    
    state[data.poolKey] = {
      symbol: data.symbol,
      lastAlertedCycleCount: data.cycleCount,
      lastAlertTimestamp: Date.now(),
      migrated: true
    };
    saveAlertState(state);
    
    return true;
  }
  
  return false;
}

export function processAlertsForCandidates(candidates: CycleAlertData[]): number {
  let alertsFired = 0;
  
  for (const candidate of candidates) {
    if (checkAndFireCycleAlert(candidate)) {
      alertsFired++;
    }
  }
  
  return alertsFired;
}
