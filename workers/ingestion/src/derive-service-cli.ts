import { randomUUID } from "node:crypto";
import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { ResearchDatabase } from "./database.js";
import { databaseLocation } from "./database-location.js";
import { deterministicDomainId } from "./ids.js";
import { matureMarketReactions } from "./market-reaction-worker.js";
import {
  runOwnerExtractionBatch,
  type OwnerExtractionBatchResult,
} from "./owner-extraction-worker.js";
import {
  derivationCycleDelaySeconds,
  ownerExtractionBatchLimit,
  shouldDeferAnalyticsForOwnerExtraction,
} from "./derivation-policy.js";

function option(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}
function requiredOption(name: string): string {
  const value = option(name);
  if (!value) throw new Error(`${name} is required`);
  return value;
}
function integerOption(name: string, fallback: number, minimum: number, maximum: number): number {
  const raw = option(name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum || value > maximum)
    throw new Error(`${name} must be between ${String(minimum)} and ${String(maximum)}`);
  return value;
}
const delay = (milliseconds: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolveDelay) => {
    const timer = setTimeout(resolveDelay, milliseconds);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolveDelay();
      },
      { once: true },
    );
  });
async function writeManifest(path: string, value: unknown): Promise<void> {
  const temporary = `${path}.tmp`;
  // Fixed path under the explicitly selected output directory.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await rename(temporary, path);
}

async function appendFailureRecord(path: string, value: unknown): Promise<void> {
  try {
    // Fixed path under the explicitly selected output directory.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await appendFile(path, `${JSON.stringify(value)}\n`, "utf8");
  } catch {
    // The original failure remains authoritative. Diagnostic persistence must
    // never mask it or prevent the lease from being released.
  }
}

async function effectiveOwnerExtractionParallelJobs(
  controlPath: string | undefined,
  configuredParallelJobs: number,
  fallbackParallelJobs: number,
): Promise<number> {
  if (controlPath === undefined) return configuredParallelJobs;
  try {
    // The optional path is explicitly supplied by the read-only supervisor.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const parsed = JSON.parse(await readFile(controlPath, "utf8")) as unknown;
    const parallelJobs =
      typeof parsed === "object" && parsed !== null && "parallelJobs" in parsed
        ? (parsed as { parallelJobs?: unknown }).parallelJobs
        : undefined;
    return Number.isInteger(parallelJobs) && Number(parallelJobs) >= fallbackParallelJobs
      ? Math.min(Number(parallelJobs), configuredParallelJobs)
      : fallbackParallelJobs;
  } catch {
    return fallbackParallelJobs;
  }
}

async function main(): Promise<void> {
  if (!process.argv.includes("--enable-read-only-derivation"))
    throw new Error("derivation service requires --enable-read-only-derivation");
  const root = process.env.INIT_CWD ?? process.cwd();
  const outputDirectory = resolve(root, requiredOption("--output-directory"));
  // Explicit CLI output directory is resolved before use.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await mkdir(outputDirectory, { recursive: true });
  const databasePath = databaseLocation(
    root,
    process.env.CFIE_DATABASE_URL ??
      option("--database") ??
      resolve(outputDirectory, "research-db"),
  );
  const intervalSeconds = integerOption("--interval-seconds", 30, 10, 3600);
  const maximumRuntimeSeconds = integerOption("--max-runtime-seconds", 604800, 60, 604800);
  const maximumOwnerBlocks = integerOption("--maximum-owner-blocks", 25, 1, 10_000);
  const ownerExtractionParallelJobs = integerOption("--owner-extraction-parallel-jobs", 2, 1, 16);
  const ownerExtractionFallbackParallelJobs = integerOption(
    "--owner-extraction-fallback-parallel-jobs",
    Math.min(8, ownerExtractionParallelJobs),
    1,
    ownerExtractionParallelJobs,
  );
  const ownerExtractionControlPath = option("--owner-extraction-control-path");
  const fullChainOwnerExtraction = process.argv.includes("--full-chain-owner-extraction");
  const filteredOwnerExtractionOnly =
    process.argv.includes("--filtered-owner-extraction-only") || !fullChainOwnerExtraction;
  if (fullChainOwnerExtraction && process.argv.includes("--filtered-owner-extraction-only"))
    throw new Error("owner extraction cannot be both full-chain and filtered-only");
  // The supervisor's recovery ceiling is intentionally large, but applying it
  // as one filtered-freshness transaction fan-out can keep a cycle open long
  // enough to miss the five-minute freshness contract. Bound each live batch
  // and immediately take another while work remains. This preserves throughput
  // while keeping lease heartbeats and freshness observations responsive.
  const effectiveMaximumOwnerBlocks = ownerExtractionBatchLimit(
    maximumOwnerBlocks,
    filteredOwnerExtractionOnly,
  );
  // Filtered collection is the live freshness lane. Once it catches up, poll
  // at least once per minute so newly finalized blocks cannot sit for the
  // supervisor's slower analytics cadence.
  const ownerExtractionIdleIntervalSeconds = filteredOwnerExtractionOnly
    ? Math.min(intervalSeconds, 60)
    : intervalSeconds;
  const paperLabEnabled = process.argv.includes("--enable-paper-style-lab");
  const paperLabIntervalSeconds = paperLabEnabled
    ? integerOption("--paper-lab-interval-seconds", 3600, 300, 86_400)
    : 3600;
  const serviceName = option("--service-name") ?? "cfie-primary-deriver";
  const ownerId = randomUUID();
  const startedAt = new Date();
  const deadlineAt = new Date(startedAt.getTime() + maximumRuntimeSeconds * 1000);
  const manifestPath = resolve(outputDirectory, "derivation-service.json");
  const failureJournalPath = resolve(outputDirectory, "derivation-service-failures.ndjson");
  const shutdown = new AbortController();
  process.once("SIGINT", () => {
    shutdown.abort();
  });
  process.once("SIGTERM", () => {
    shutdown.abort();
  });
  const deadline = setTimeout(() => {
    shutdown.abort();
  }, maximumRuntimeSeconds * 1000);
  const database = new ResearchDatabase(databasePath);
  let leaseAcquired = false;
  let completedCycles = 0;
  let lastPaperLabAt: Date | undefined;
  let leaseHeartbeatTimer: NodeJS.Timeout | undefined;
  let leaseHeartbeatInFlight: Promise<Date> | undefined;
  let leaseHeartbeatFailure: unknown;
  const leaseMs = 300_000;
  const heartbeatRetryAttempts = 3;
  const heartbeatRetryDelayMs = 2_000;
  const heartbeatLease = (): Promise<Date> => {
    if (leaseHeartbeatInFlight) return leaseHeartbeatInFlight;
    const operation = (async () => {
      let lastError: unknown;
      for (let attempt = 1; attempt <= heartbeatRetryAttempts; attempt += 1) {
        if (shutdown.signal.aborted) throw new Error("derivation service shutdown requested");
        const heartbeatAt = new Date();
        try {
          const heartbeat = await database.heartbeatCollectionServiceLease(
            serviceName,
            ownerId,
            heartbeatAt.toISOString(),
            new Date(heartbeatAt.getTime() + leaseMs).toISOString(),
          );
          // A false result means ownership changed. Retrying would risk two
          // active derivers, so fail closed immediately.
          if (!heartbeat) throw new Error("derivation service lease was lost");
          return heartbeatAt;
        } catch (error: unknown) {
          if (error instanceof Error && error.message === "derivation service lease was lost")
            throw error;
          lastError = error;
          if (attempt < heartbeatRetryAttempts) await delay(heartbeatRetryDelayMs, shutdown.signal);
        }
      }
      const detail = lastError instanceof Error ? lastError.message : String(lastError);
      throw new Error(
        `derivation service lease heartbeat failed after ${String(heartbeatRetryAttempts)} attempts: ${detail}`,
      );
    })();
    leaseHeartbeatInFlight = operation;
    operation.then(
      () => {
        if (leaseHeartbeatInFlight === operation) leaseHeartbeatInFlight = undefined;
      },
      (error: unknown) => {
        leaseHeartbeatFailure = error;
        shutdown.abort();
        if (leaseHeartbeatInFlight === operation) leaseHeartbeatInFlight = undefined;
      },
    );
    return operation;
  };
  const assertHeartbeatHealthy = (): void => {
    if (leaseHeartbeatFailure !== undefined)
      throw leaseHeartbeatFailure instanceof Error
        ? leaseHeartbeatFailure
        : new Error("derivation service lease heartbeat failed");
  };
  const stopLeaseHeartbeat = async (): Promise<void> => {
    if (leaseHeartbeatTimer !== undefined) {
      clearInterval(leaseHeartbeatTimer);
      leaseHeartbeatTimer = undefined;
    }
    if (leaseHeartbeatInFlight !== undefined) {
      try {
        await leaseHeartbeatInFlight;
      } catch {
        // The main loop reports the shared heartbeat failure.
      }
    }
  };
  try {
    await database.migrate(resolve(root, "infra/postgres/migrations"));
    const now = new Date();
    leaseAcquired = await database.acquireCollectionServiceLease(
      serviceName,
      ownerId,
      now.toISOString(),
      new Date(now.getTime() + leaseMs).toISOString(),
    );
    if (!leaseAcquired) throw new Error(`another active derivation service owns ${serviceName}`);
    leaseHeartbeatTimer = setInterval(() => {
      void heartbeatLease().catch(() => {
        // The shared failure state aborts the service and is rethrown on the main loop.
      });
    }, 60_000);
    await writeManifest(manifestPath, {
      mode: "READ_ONLY_DERIVATION",
      authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
      ownerExtractionMode: filteredOwnerExtractionOnly ? "FILTERED_ONLY" : "FULL_CHAIN",
      maximumOwnerBlocks: effectiveMaximumOwnerBlocks,
      ownerExtractionIdleIntervalSeconds,
      serviceName,
      ownerId,
      status: "RUNNING",
      startedAt: startedAt.toISOString(),
      heartbeatAt: now.toISOString(),
      deadlineAt: deadlineAt.toISOString(),
      completedCycles,
    });
    while (!shutdown.signal.aborted) {
      assertHeartbeatHealthy();
      const cycleStarted = new Date();
      const asOf = cycleStarted.toISOString();
      let ownerExtraction: OwnerExtractionBatchResult | undefined;
      let ownerExtractionError: string | undefined;
      const effectiveParallelJobs = await effectiveOwnerExtractionParallelJobs(
        ownerExtractionControlPath === undefined
          ? undefined
          : resolve(root, ownerExtractionControlPath),
        ownerExtractionParallelJobs,
        ownerExtractionFallbackParallelJobs,
      );
      try {
        ownerExtraction = await runOwnerExtractionBatch(
          database,
          effectiveMaximumOwnerBlocks,
          effectiveParallelJobs,
          filteredOwnerExtractionOnly,
        );
      } catch (error: unknown) {
        ownerExtractionError = error instanceof Error ? error.message : String(error);
      }

      const latestCycle: Record<string, unknown> = {
        cycle: completedCycles + 1,
        startedAt: cycleStarted.toISOString(),
        ownerExtractionParallelJobs: effectiveParallelJobs,
        ...(ownerExtraction === undefined ? {} : { ownerExtraction }),
        ...(ownerExtractionError === undefined ? {} : { ownerExtractionError }),
      };
      const writeAnalyticsCheckpoint = async (stage: string): Promise<void> => {
        latestCycle.analyticsStage = stage;
        await writeManifest(manifestPath, {
          mode: "READ_ONLY_DERIVATION",
          authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
          ownerExtractionMode: filteredOwnerExtractionOnly ? "FILTERED_ONLY" : "FULL_CHAIN",
          maximumOwnerBlocks: effectiveMaximumOwnerBlocks,
          ownerExtractionIdleIntervalSeconds,
          serviceName,
          ownerId,
          status: "RUNNING",
          startedAt: startedAt.toISOString(),
          heartbeatAt: new Date().toISOString(),
          deadlineAt: deadlineAt.toISOString(),
          completedCycles,
          latestCycle,
        });
      };
      const ownerBacklogRemaining = ownerExtraction?.remaining ?? true;
      if (shouldDeferAnalyticsForOwnerExtraction(ownerBacklogRemaining)) {
        latestCycle.analyticsDeferred = {
          reason: "OWNER_EXTRACTION_BACKLOG",
          retryDelaySeconds: derivationCycleDelaySeconds(intervalSeconds, true),
        };
      } else {
        try {
          await writeAnalyticsCheckpoint("PAPER_LAB");
          const paperLabDue =
            paperLabEnabled &&
            (lastPaperLabAt === undefined ||
              cycleStarted.getTime() - lastPaperLabAt.getTime() >= paperLabIntervalSeconds * 1000);
          const paperLab = paperLabDue ? await database.runPaperStyleLabCycle(asOf) : undefined;
          if (paperLab !== undefined) lastPaperLabAt = cycleStarted;
          await writeAnalyticsCheckpoint("CAPITAL_FLOW_EPISODES");
          const capitalFlowEpisodes = await database.materializeCapitalFlowEpisodes({
            asOf,
            windowSeconds: 60,
            finalizationGraceSeconds: 120,
            maximumWindows: 100,
          });
          await writeAnalyticsCheckpoint("EPISODE_PROTOCOL_CONTEXTS");
          const episodeProtocolContexts = await database.materializeEpisodeProtocolContexts({
            asOf,
            maximumEpisodes: 500,
          });
          await writeAnalyticsCheckpoint("MARKET_REACTIONS");
          const marketReactions = await matureMarketReactions(database, {
            targets: [
              {
                venue: "coinbase-exchange",
                instrumentId: deterministicDomainId("instrument", "coinbase:SOL-USD"),
              },
              {
                venue: "binance-us-spot",
                instrumentId: deterministicDomainId("instrument", "binance-us-spot:SOLUSDT"),
              },
            ],
            windowsSeconds: [60, 300, 900, 3600, 21_600, 86_400],
            asOf,
            maximumEventsPerWindow: 5,
            maximumSnapshotAgeSeconds: 60,
          });
          await writeAnalyticsCheckpoint("MARKET_REGIME");
          const marketRegime = await database.computeAndPersistMarketRegime({
            asOf,
            windowSeconds: 3600,
            minimumSamples: 12,
            directionThresholdPct: 0.25,
            volatilityThresholdPct: 0.15,
          });
          await writeAnalyticsCheckpoint("CAPITAL_OUTCOMES");
          const capitalOutcomesLabeled = await database.labelCapitalEventForwardOutcomes(
            asOf,
            30,
            60,
            50,
          );
          await writeAnalyticsCheckpoint("BENCHMARK_OUTCOMES");
          const benchmarkOutcomesLabeled = await database.labelCapitalEventBenchmarkOutcomes({
            venue: "coinbase-exchange",
            instrumentId: deterministicDomainId("instrument", "coinbase:BTC-USD"),
            asOf,
            maximumEntryAgeSeconds: 30,
            maximumExitDelaySeconds: 60,
            maximumEvents: 50,
          });
          // Historical protocol windows are derivation work, not a freshness
          // prerequisite. Bound each pass so catch-up cannot monopolize the
          // live owner-extraction lane after it reaches the head of the queue.
          await writeAnalyticsCheckpoint("PROTOCOL_FLOW_WINDOWS");
          const protocolFlowWindows = await database.materializePumpSwapFlowWindows(
            asOf,
            asOf,
            100,
          );
          await writeAnalyticsCheckpoint("PROTOCOL_FLOW_OUTCOMES");
          const protocolFlowOutcomesLabeled = await database.labelPumpSwapFlowForwardOutcomes(
            asOf,
            30,
            60,
            100,
          );
          await writeAnalyticsCheckpoint("PROTOCOL_FLOW_BENCHMARKS");
          const protocolFlowBenchmarkOutcomesLabeled =
            await database.labelPumpSwapFlowBenchmarkOutcomes({ asOf, maximumOutcomes: 100 });
          // Full-history entity rollup scans the complete capital-event archive
          // and belongs to the separately supervised research lane. Keeping it
          // out of the live deriver prevents historical aggregation from
          // starving newly normalized owner evidence after catch-up.
          await writeAnalyticsCheckpoint("ENTITY_ROLLUP_DEFERRED_TO_RESEARCH");
          Object.assign(latestCycle, {
            analyticsStage: "COMPLETE",
            capitalFlowEpisodes,
            episodeProtocolContexts,
            marketReactions,
            marketRegime,
            capitalOutcomesLabeled,
            benchmarkOutcomesLabeled,
            protocolFlowWindows,
            protocolFlowOutcomesLabeled,
            protocolFlowBenchmarkOutcomesLabeled,
            ...(paperLab === undefined ? {} : { paperLab }),
          });
        } catch (error: unknown) {
          latestCycle.analyticsError = error instanceof Error ? error.message : String(error);
        }
      }
      completedCycles += 1;
      const heartbeatAt = await heartbeatLease();
      assertHeartbeatHealthy();
      latestCycle.completedAt = heartbeatAt.toISOString();
      await writeManifest(manifestPath, {
        mode: "READ_ONLY_DERIVATION",
        authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
        ownerExtractionMode: filteredOwnerExtractionOnly ? "FILTERED_ONLY" : "FULL_CHAIN",
        maximumOwnerBlocks: effectiveMaximumOwnerBlocks,
        ownerExtractionIdleIntervalSeconds,
        serviceName,
        ownerId,
        startedAt: startedAt.toISOString(),
        heartbeatAt: heartbeatAt.toISOString(),
        deadlineAt: deadlineAt.toISOString(),
        completedCycles,
        latestCycle,
      });
      await delay(
        derivationCycleDelaySeconds(ownerExtractionIdleIntervalSeconds, ownerBacklogRemaining) *
          1000,
        shutdown.signal,
      );
    }
    await stopLeaseHeartbeat();
    await database.releaseCollectionServiceLease(
      serviceName,
      ownerId,
      new Date().toISOString(),
      "STOPPED",
    );
  } catch (error: unknown) {
    await stopLeaseHeartbeat();
    const failedAt = new Date().toISOString();
    const errorMessage = error instanceof Error ? error.message : String(error);
    await appendFailureRecord(failureJournalPath, {
      failedAt,
      serviceName,
      ownerId,
      startedAt: startedAt.toISOString(),
      completedCycles,
      error: errorMessage,
    });
    if (leaseAcquired) {
      try {
        await writeManifest(manifestPath, {
          mode: "READ_ONLY_DERIVATION",
          authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
          ownerExtractionMode: filteredOwnerExtractionOnly ? "FILTERED_ONLY" : "FULL_CHAIN",
          maximumOwnerBlocks: effectiveMaximumOwnerBlocks,
          ownerExtractionIdleIntervalSeconds,
          serviceName,
          ownerId,
          status: "FAILED",
          startedAt: startedAt.toISOString(),
          failedAt,
          deadlineAt: deadlineAt.toISOString(),
          completedCycles,
          error: errorMessage,
        });
      } catch {
        // The append-only journal above is the durable fallback if replacing
        // the human-readable manifest is itself the failing operation.
      }
    }
    if (leaseAcquired)
      await database.releaseCollectionServiceLease(
        serviceName,
        ownerId,
        new Date().toISOString(),
        "FAILED",
        errorMessage,
      );
    throw error;
  } finally {
    await stopLeaseHeartbeat();
    clearTimeout(deadline);
    shutdown.abort();
    await database.close();
  }
}
main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
