/**
 * Liquidity Runtime Status — Slice 10
 * Single in-memory source of truth for scheduler/collection status.
 * No fake timestamps, no heartbeats.
 */

export interface LiquidityRuntimeStatus {
  lastSnapshotAt: string | null;
  lastSuccessfulCycleScanAt: string | null;
  trackedPools: number;
  totalSnapshotsRecorded: number;
  schedulerRunning: boolean;
}

let status: LiquidityRuntimeStatus = {
  lastSnapshotAt: null,
  lastSuccessfulCycleScanAt: null,
  trackedPools: 0,
  totalSnapshotsRecorded: 0,
  schedulerRunning: false,
};

export function getLiquidityRuntimeStatus(): LiquidityRuntimeStatus {
  return { ...status };
}

export function setSchedulerRunning(running: boolean) {
  status = { ...status, schedulerRunning: running };
}

export function recordSuccessfulCollection(opts: {
  trackedPools: number;
  snapshotsAdded: number;
}) {
  const now = new Date().toISOString();
  status = {
    ...status,
    lastSnapshotAt: now,
    lastSuccessfulCycleScanAt: now,
    trackedPools: opts.trackedPools,
    totalSnapshotsRecorded: status.totalSnapshotsRecorded + opts.snapshotsAdded,
  };
}
