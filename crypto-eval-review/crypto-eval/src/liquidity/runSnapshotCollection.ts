/**
 * runSnapshotCollection — Slice 10
 *
 * Single reusable entry point for liquidity snapshot collection.
 * Used by both the hourly scheduler and any manual trigger.
 *
 * Constraints:
 * - READ-ONLY, no trading, no private keys
 * - Reuses existing poolInspector, runtimeValidator, appendLiquiditySnapshot
 * - Does NOT touch 10x Gems or Hidden Gems
 * - No scoring changes, no threshold changes
 */

import * as fs from 'fs';
import * as path from 'path';
import { inspectLiquidityPool, logLiquiditySnapshot } from './poolInspector';
import { recordSuccessfulCollection } from './liquidityRuntimeStatus';

const HISTORY_FILE = path.join(process.cwd(), 'src/state/liquidityHistory.json');

let isSnapshotCollectionRunning = false;

/**
 * Load all tracked pool symbols from persisted history.
 * Returns an array of { poolKey, symbol } for every pool that has data.
 */
function loadTrackedPools(): Array<{ poolKey: string; symbol: string }> {
  try {
    if (!fs.existsSync(HISTORY_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf-8'));
    const results: Array<{ poolKey: string; symbol: string }> = [];

    for (const [key, entry] of Object.entries(raw)) {
      if (key === '_migrationComplete') continue;
      if (!entry || typeof entry !== 'object') continue;

      const poolEntry = entry as any;
      const symbol: string = poolEntry.symbol || key;
      const history: any[] = Array.isArray(poolEntry.history) ? poolEntry.history : [];
      if (history.length === 0) continue;

      results.push({ poolKey: key, symbol });
    }

    return results;
  } catch (err) {
    console.error('[COLLECTION] Failed to load tracked pools:', err);
    return [];
  }
}

export async function runSnapshotCollection(): Promise<void> {
  if (isSnapshotCollectionRunning) {
    console.log('[COLLECTION] Snapshot collection already running, skipping');
    return;
  }

  isSnapshotCollectionRunning = true;

  try {
    console.log('[COLLECTION] Starting liquidity snapshot collection');

    const trackedPools = loadTrackedPools();
    console.log(`[COLLECTION] Found ${trackedPools.length} tracked pools`);

    if (trackedPools.length === 0) {
      console.log('[COLLECTION] No tracked pools found — nothing to collect');
      return;
    }

    let snapshotsAdded = 0;

    // Process in small batches to avoid rate-limiting DEXScreener
    const BATCH_SIZE = 5;
    for (let i = 0; i < trackedPools.length; i += BATCH_SIZE) {
      const batch = trackedPools.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async ({ symbol }) => {
          try {
            const snapshot = await inspectLiquidityPool(symbol);
            if (!snapshot.error) {
              logLiquiditySnapshot(symbol, snapshot);
              snapshotsAdded++;
            } else {
              console.log(`[COLLECTION] Skipped ${symbol}: ${snapshot.error}`);
            }
          } catch (err) {
            console.error(`[COLLECTION] Error collecting ${symbol}:`, err);
          }
        })
      );

      // Small delay between batches to be a good API citizen
      if (i + BATCH_SIZE < trackedPools.length) {
        await new Promise(resolve => setTimeout(resolve, 300));
      }
    }

    recordSuccessfulCollection({
      trackedPools: trackedPools.length,
      snapshotsAdded,
    });

    console.log(`[COLLECTION] Snapshot collection complete — ${snapshotsAdded}/${trackedPools.length} pools updated`);
  } catch (error) {
    console.error('[COLLECTION] Snapshot collection failed:', error);
  } finally {
    isSnapshotCollectionRunning = false;
  }
}
