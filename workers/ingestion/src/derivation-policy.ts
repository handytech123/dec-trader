export function shouldRefreshEntityRollup(input: {
  readonly completedCycles: number;
  readonly ownerExtractionRemaining: boolean;
  readonly completionRollupPerformed: boolean;
  readonly periodicCycleInterval?: number;
}): boolean {
  const interval = input.periodicCycleInterval ?? 120;
  if (!Number.isInteger(interval) || interval < 1)
    throw new Error("periodicCycleInterval must be positive");
  if (!input.ownerExtractionRemaining && !input.completionRollupPerformed) return true;
  return input.completedCycles > 0 && input.completedCycles % interval === 0;
}

export function shouldDeferAnalyticsForOwnerExtraction(ownerExtractionRemaining: boolean): boolean {
  return ownerExtractionRemaining;
}

export function derivationCycleDelaySeconds(
  intervalSeconds: number,
  ownerExtractionRemaining: boolean,
): number {
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 1)
    throw new Error("intervalSeconds must be positive");
  // A catch-up batch can run for minutes. Sleeping another 30 seconds while
  // work remains creates a sawtooth backlog even when CPU, RAM, and database
  // pressure are safe. The supervisor still controls extraction parallelism,
  // so retain a short yield without idling the recovery lane.
  return ownerExtractionRemaining ? 1 : intervalSeconds;
}

export function ownerExtractionBatchLimit(
  configuredMaximumBlocks: number,
  filteredOnly: boolean,
): number {
  if (!Number.isInteger(configuredMaximumBlocks) || configuredMaximumBlocks < 1)
    throw new Error("configuredMaximumBlocks must be positive");
  // A finalized Solana block can expand to hundreds of MiB while gzip, JSON,
  // schema validation, and owner evidence coexist. Keep the live lane's unit
  // of work small enough to complete and heartbeat instead of accumulating a
  // multi-GiB batch that dies before publishing any progress.
  return filteredOnly ? Math.min(configuredMaximumBlocks, 50) : configuredMaximumBlocks;
}

export function ownerExtractionWaveParallelism(configuredParallelism: number): number {
  if (!Number.isInteger(configuredParallelism) || configuredParallelism < 1)
    throw new Error("configuredParallelism must be positive");
  // Supervisor concurrency is a throughput ceiling, not permission to inflate
  // many full Solana blocks simultaneously. Four blocks retain useful database
  // overlap while bounding peak heap use after filtered transaction parsing.
  return Math.min(configuredParallelism, 4);
}

export function ownerExtractionLaneLimits(limit: number): {
  readonly newest: number;
  readonly oldest: number;
} {
  if (!Number.isInteger(limit) || limit < 1) throw new Error("limit must be positive");
  // Most capacity protects live freshness, while a reserved lane guarantees
  // that continuously arriving blocks cannot starve the oldest eligible work.
  // A one-row probe uses the oldest lane so `remaining` also reflects debt.
  const oldest = limit === 1 ? 1 : Math.max(1, Math.floor(limit / 4));
  return { newest: limit - oldest, oldest };
}
