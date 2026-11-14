/**
 * Liquidity Snapshot Scheduler — Slice 10
 *
 * Runs runSnapshotCollection() every hour automatically.
 * Must be started once on server boot.
 *
 * Rules:
 * - 1-hour interval only (60 * 60 * 1000 ms)
 * - Does NOT run immediately on startup
 * - First run happens after one full interval
 * - Prevents duplicate scheduler instances
 */

import { runSnapshotCollection } from './runSnapshotCollection';
import { setSchedulerRunning } from './liquidityRuntimeStatus';

const SNAPSHOT_INTERVAL_MS = 60 * 60 * 1000; // 1 hour — do not shorten
let schedulerStarted = false;

export function startLiquidityScheduler() {
  if (schedulerStarted) {
    console.log('[SCHEDULER] Liquidity scheduler already running');
    return;
  }

  schedulerStarted = true;
  setSchedulerRunning(true);

  console.log('[SCHEDULER] Starting liquidity scheduler (1 hour cadence)');

  const scheduledRun = async () => {
    try {
      console.log('[SCHEDULER] Running scheduled liquidity snapshot collection');
      await runSnapshotCollection();
    } catch (error) {
      console.error('[SCHEDULER] Scheduled run failed:', error);
    }
  };

  // Do NOT run immediately on startup.
  // First run happens after one full 1-hour interval.
  setInterval(scheduledRun, SNAPSHOT_INTERVAL_MS);
}
