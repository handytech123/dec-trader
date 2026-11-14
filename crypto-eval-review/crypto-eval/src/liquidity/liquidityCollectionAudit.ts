/**
 * Liquidity Collection Audit — Slice 10B
 *
 * Separates active tracked pools from historical-only pools.
 * Diagnostic only — read-only, no mutations.
 */

import * as fs from 'fs';
import * as path from 'path';

const HISTORY_FILE = path.join(process.cwd(), 'src/state/liquidityHistory.json');

export interface LiquidityCollectionAudit {
  activeTrackedPools: number;
  historicalPoolsObserved: number;
  historicalOnlyPools: number;
  activePoolKeys: string[];
  historicalPoolKeys: string[];
  historicalOnlyPoolKeys: string[];
}

function readHistory(): Record<string, any> {
  try {
    if (!fs.existsSync(HISTORY_FILE)) return {};
    return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
  } catch {
    return {};
  }
}

export function getLiquidityCollectionAudit(): LiquidityCollectionAudit {
  const raw = readHistory();

  const historicalPoolKeys: string[] = [];
  const activePoolKeys: string[] = [];

  for (const [key, entry] of Object.entries(raw)) {
    if (key === '_migrationComplete') continue;
    if (!entry || typeof entry !== 'object') continue;

    const poolEntry = entry as any;
    historicalPoolKeys.push(key);

    // Active = has at least one snapshot (same criterion as runSnapshotCollection)
    const history: any[] = Array.isArray(poolEntry.history) ? poolEntry.history : [];
    if (history.length > 0) {
      activePoolKeys.push(key);
    }
  }

  const activeSet = new Set(activePoolKeys);
  const historicalOnlyPoolKeys = historicalPoolKeys.filter(k => !activeSet.has(k));

  return {
    activeTrackedPools: activePoolKeys.length,
    historicalPoolsObserved: historicalPoolKeys.length,
    historicalOnlyPools: historicalOnlyPoolKeys.length,
    activePoolKeys,
    historicalPoolKeys,
    historicalOnlyPoolKeys,
  };
}
