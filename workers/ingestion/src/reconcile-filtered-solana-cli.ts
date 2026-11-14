import { fileURLToPath } from "node:url";
import {
  HttpJsonRpcTransport,
  SolanaChainProvider,
} from "@autonomous-trading-lab/solana-chain-provider";
import type { RawBlock } from "@autonomous-trading-lab/provider-sdk";
import { ResearchDatabase } from "./database.js";
import { databaseLocation } from "./database-location.js";

function option(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function requiredOption(name: string): string {
  const value = option(name);
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function blockSignatures(block: RawBlock): ReadonlySet<string> {
  if (
    typeof block.payload !== "object" ||
    block.payload === null ||
    !("transactions" in block.payload)
  )
    return new Set();
  const transactions = (block.payload as { transactions?: unknown }).transactions;
  if (!Array.isArray(transactions)) return new Set();
  const signatures = new Set<string>();
  for (const item of transactions) {
    if (typeof item !== "object" || item === null || !("transaction" in item)) continue;
    const transaction = (item as { transaction?: unknown }).transaction;
    if (typeof transaction !== "object" || transaction === null || !("signatures" in transaction))
      continue;
    const values = (transaction as { signatures?: unknown }).signatures;
    if (Array.isArray(values)) {
      for (const value of values) if (typeof value === "string") signatures.add(value);
    }
  }
  return signatures;
}

async function main(): Promise<void> {
  if (!process.argv.includes("--enable-read-only-reconciliation"))
    throw new Error(
      "reconciliation is disabled; pass --enable-read-only-reconciliation explicitly",
    );
  const normalizationOnly = process.argv.includes("--normalization-only");
  const endpoint = option("--rpc-endpoint") ?? process.env.CFIE_SOLANA_RPC_URL;
  if (!normalizationOnly && !endpoint) throw new Error("a finalized RPC endpoint is required");
  const limit = Number(option("--limit") ?? 100);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10_000)
    throw new Error("--limit must be between 1 and 10000");
  const maximumParallelBlocks = Number(option("--max-parallel-blocks") ?? 1);
  if (
    !Number.isInteger(maximumParallelBlocks) ||
    maximumParallelBlocks < 1 ||
    maximumParallelBlocks > 20
  )
    throw new Error("--max-parallel-blocks must be between 1 and 20");
  const newestParallelBlocks = Number(
    option("--newest-parallel-blocks") ?? Math.max(1, Math.ceil((maximumParallelBlocks * 2) / 3)),
  );
  const oldestParallelBlocks = Number(
    option("--oldest-parallel-blocks") ?? maximumParallelBlocks - newestParallelBlocks,
  );
  if (
    !Number.isInteger(newestParallelBlocks) ||
    newestParallelBlocks < 1 ||
    newestParallelBlocks > maximumParallelBlocks
  )
    throw new Error("--newest-parallel-blocks must be between 1 and --max-parallel-blocks");
  if (
    !Number.isInteger(oldestParallelBlocks) ||
    oldestParallelBlocks < 0 ||
    oldestParallelBlocks > maximumParallelBlocks
  )
    throw new Error("--oldest-parallel-blocks must be between 0 and --max-parallel-blocks");
  if (newestParallelBlocks + oldestParallelBlocks !== maximumParallelBlocks)
    throw new Error("fresh and backlog workers must add up to --max-parallel-blocks");
  const requestsPerLane = Number(option("--requests-per-lane") ?? 1);
  if (!Number.isInteger(requestsPerLane) || requestsPerLane < 1 || requestsPerLane > 4)
    throw new Error("--requests-per-lane must be between 1 and 4");
  const maximumPasses = Number(option("--maximum-passes") ?? 1);
  if (!Number.isInteger(maximumPasses) || maximumPasses < 1 || maximumPasses > 100)
    throw new Error("--maximum-passes must be between 1 and 100");
  const newestSharePercent = Number(option("--newest-share-percent") ?? 75);
  if (!Number.isInteger(newestSharePercent) || newestSharePercent < 0 || newestSharePercent > 100)
    throw new Error("--newest-share-percent must be between 0 and 100");
  const minimumAgeSeconds = Number(option("--minimum-age-seconds") ?? 30);
  if (!Number.isInteger(minimumAgeSeconds) || minimumAgeSeconds < 0 || minimumAgeSeconds > 600)
    throw new Error("--minimum-age-seconds must be between 0 and 600");
  const invocationDirectory = process.env.INIT_CWD ?? process.cwd();
  const databasePath = databaseLocation(
    invocationDirectory,
    process.env.CFIE_DATABASE_URL ?? requiredOption("--database"),
  );
  const database = new ResearchDatabase(databasePath);
  const provider = endpoint
    ? new SolanaChainProvider(new HttpJsonRpcTransport(endpoint))
    : undefined;
  const canonicalStorage = database.chainCollectionStorage();
  let finalized = 0;
  let missing = 0;
  let failed = 0;
  let normalized = 0;
  let examined = 0;
  let newestExamined = 0;
  let oldestExamined = 0;
  let passes = 0;
  try {
    await database.migrate(
      fileURLToPath(new URL("../../../infra/postgres/migrations/", import.meta.url)),
    );
    if (normalizationOnly) {
      normalized = await database.linkExistingFinalizedFilteredTransactions(limit);
      process.stdout.write(
        `${JSON.stringify({ mode: "READ_ONLY_FILTERED_NORMALIZATION_LINK", normalized })}\n`,
      );
      return;
    }
    for (let pass = 0; pass < maximumPasses; pass += 1) {
      // Link already-normalized finalized blocks first. This is database-only and must not be
      // starved behind a slow or rate-limited RPC reconciliation backlog.
      const newestLimit = Math.ceil((limit * newestSharePercent) / 100);
      if (newestLimit > 0)
        normalized += await database.linkExistingFinalizedFilteredTransactions(
          newestLimit,
          3,
          new Date().toISOString(),
          "NEWEST",
        );
      const oldestLimit = limit - newestLimit;
      if (oldestLimit > 0)
        normalized += await database.linkExistingFinalizedFilteredTransactions(
          oldestLimit,
          3,
          new Date().toISOString(),
          "OLDEST",
        );
      const receivedBefore = new Date(Date.now() - minimumAgeSeconds * 1000).toISOString();
      const [newestCandidates, oldestCandidates] = await Promise.all([
        database.pendingFilteredTransactions(limit, "NEWEST", receivedBefore),
        database.pendingFilteredTransactions(limit, "OLDEST", receivedBefore),
      ]);
      const selected = new Set<string>();
      const newestSelected: (typeof newestCandidates)[number][] = [];
      for (const record of newestCandidates.slice(0, newestLimit)) {
        selected.add(`${record.providerId}:${record.filterId}:${record.signature}`);
        newestSelected.push(record);
      }
      const oldestSelected: (typeof oldestCandidates)[number][] = [];
      for (const record of oldestCandidates) {
        if (newestSelected.length + oldestSelected.length >= limit) break;
        const key = `${record.providerId}:${record.filterId}:${record.signature}`;
        if (selected.has(key)) continue;
        selected.add(key);
        oldestSelected.push(record);
      }
      const pending = [...newestSelected, ...oldestSelected];
      if (pending.length === 0) break;
      passes += 1;
      examined += pending.length;
      newestExamined += newestSelected.length;
      oldestExamined += oldestSelected.length;
      const failedBeforePass = failed;
      const newestRecordsBySlot = new Map<string, typeof pending>();
      for (const record of newestSelected)
        newestRecordsBySlot.set(record.slot, [
          ...(newestRecordsBySlot.get(record.slot) ?? []),
          record,
        ]);
      const oldestRecordsBySlot = new Map<string, typeof pending>();
      for (const record of oldestSelected) {
        const newestGroup = newestRecordsBySlot.get(record.slot);
        if (newestGroup) newestRecordsBySlot.set(record.slot, [...newestGroup, record]);
        else
          oldestRecordsBySlot.set(record.slot, [
            ...(oldestRecordsBySlot.get(record.slot) ?? []),
            record,
          ]);
      }
      const newestSlotGroups = [...newestRecordsBySlot.entries()];
      const oldestSlotGroups = [...oldestRecordsBySlot.entries()];
      const completedSlots: {
        readonly records: typeof pending;
        readonly block: RawBlock;
        readonly signatures: ReadonlySet<string>;
      }[] = [];
      const reconcileSlot = async ([
        ,
        records,
      ]: (typeof newestSlotGroups)[number]): Promise<void> => {
        try {
          if (!provider) throw new Error("a finalized RPC endpoint is required");
          const block = await provider.getBlock(records[0]?.slot ?? "");
          const signatures = blockSignatures(block);
          completedSlots.push({ records, block, signatures });
        } catch {
          // RPC availability is not evidence about transaction finality. Leave the record pending
          // for a later bounded run. Ending this run on any failed pass provides automatic backoff
          // instead of hammering a rate-limited provider with consecutive retries.
          failed += records.length;
        }
      };
      const reconcileLane = async (
        slotGroups: typeof newestSlotGroups,
        parallelBlocks: number,
      ): Promise<void> => {
        if (parallelBlocks === 0 || slotGroups.length === 0) return;
        // The logical newest/oldest lane allocation remains fixed by the supervisor. A bounded
        // request window lets each lane hide RPC latency without adding another reconciler process
        // or changing the protected 3-newest/1-oldest split. Safety fallback sets the window to 1.
        const requestWorkers = Math.min(parallelBlocks * requestsPerLane, slotGroups.length);
        await Promise.all(
          Array.from({ length: requestWorkers }, async () => {
            for (;;) {
              const group = slotGroups.shift();
              if (!group) return;
              await reconcileSlot(group);
            }
          }),
        );
      };
      await Promise.all([
        reconcileLane(newestSlotGroups, newestParallelBlocks),
        reconcileLane(oldestSlotGroups, oldestParallelBlocks),
      ]);
      // Keep the bounded RPC window busy until the selected blocks have been fetched. Persisting
      // each block inside its request worker made every lane wait on compression and three
      // database round trips before it could issue its next request. Small canonical batches keep
      // memory and transaction size bounded while preserving the finalized block as the evidence
      // source for every reconciliation.
      const persistenceBatchSize = maximumParallelBlocks * requestsPerLane;
      for (let offset = 0; offset < completedSlots.length; offset += persistenceBatchSize) {
        const batch = completedSlots.slice(offset, offset + persistenceBatchSize);
        try {
          const canonicalBlocks = batch
            .filter(({ records, signatures }) =>
              records.some((record) => signatures.has(record.signature)),
            )
            .map(({ block }) => block);
          if (canonicalBlocks.length > 0) {
            if (canonicalStorage.appendMany) await canonicalStorage.appendMany(canonicalBlocks);
            else for (const block of canonicalBlocks) await canonicalStorage.append(block);
          }
          for (const { records, block, signatures } of batch) {
            for (const record of records) {
              try {
                const isPresent = signatures.has(record.signature);
                await database.persistFilteredTransactionReconciliation({
                  providerId: record.providerId,
                  filterId: record.filterId,
                  signature: record.signature,
                  status: isPresent ? "FINALIZED" : "MISSING",
                  reconciledAt: new Date().toISOString(),
                  ...(isPresent
                    ? { finalizedBlockHash: block.providerRef }
                    : { detail: "signature absent from finalized block" }),
                });
                if (isPresent) finalized += 1;
                else missing += 1;
              } catch {
                failed += 1;
              }
            }
          }
        } catch {
          // A canonical persistence failure must never be converted into finality evidence. Leave
          // the whole bounded batch pending and let the supervisor's safety fallback back off.
          failed += batch.reduce((total, item) => total + item.records.length, 0);
        }
      }
      if (failed > failedBeforePass || pending.length < limit) break;
    }
    process.stdout.write(
      `${JSON.stringify({ mode: "READ_ONLY_FINALIZED_RECONCILIATION", passes, examined, newestExamined, oldestExamined, finalized, missing, failed, normalized, maximumParallelBlocks, newestParallelBlocks, oldestParallelBlocks, requestsPerLane, maximumConcurrentRequests: maximumParallelBlocks * requestsPerLane, maximumPasses, newestSharePercent, minimumAgeSeconds })}\n`,
    );
  } finally {
    await database.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
