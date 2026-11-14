import { mkdir, rename, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { ResearchDatabase } from "./database.js";
import { databaseLocation } from "./database-location.js";
import { runBoundedSolanaNormalizationWorker } from "./observation.js";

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

async function writeManifest(path: string, value: unknown): Promise<void> {
  const temporary = `${path}.tmp`;
  // Both paths are fixed filenames under the explicitly selected output directory.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await rename(temporary, path);
}

async function main(): Promise<void> {
  if (!process.argv.includes("--enable-read-only-normalization"))
    throw new Error("normalization service requires --enable-read-only-normalization");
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
  const workerIndex = integerOption("--worker-index", 1, 1, 32);
  const maximumRuntimeSeconds = integerOption("--max-runtime-seconds", 604_800, 60, 604_800);
  const claimBatchSize = integerOption("--claim-batch-size", 5, 1, 100);
  const retainUnfilteredBlocks = process.argv.includes("--retain-unfiltered-blocks");
  const startedAt = new Date();
  const manifestPath = resolve(
    outputDirectory,
    `normalization-service-${String(workerIndex)}.json`,
  );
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
  try {
    await database.migrate(resolve(root, "infra/postgres/migrations"));
    await writeManifest(manifestPath, {
      mode: "READ_ONLY_RESEARCH_NORMALIZATION",
      status: "RUNNING",
      authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
      parserVersion: 4,
      workerIndex,
      processId: process.pid,
      startedAt: startedAt.toISOString(),
    });
    const result = await runBoundedSolanaNormalizationWorker(
      database,
      {
        maximumJobs: 1000,
        claimBatchSize,
        leaseMs: 300_000,
        maximumAttempts: 5,
        retryBackoffMs: 5000,
        maximumParallelJobs: 1,
        retainUnfilteredBlocks,
      },
      maximumRuntimeSeconds + 1,
      1000,
      shutdown.signal,
    );
    await writeManifest(manifestPath, {
      mode: "READ_ONLY_RESEARCH_NORMALIZATION",
      status: "COMPLETE",
      authority: "NO_WALLET_NO_SIGNING_NO_SUBMISSION_NO_ORDERS",
      parserVersion: 4,
      workerIndex,
      processId: process.pid,
      startedAt: startedAt.toISOString(),
      completedAt: new Date().toISOString(),
      result,
    });
  } finally {
    clearTimeout(deadline);
    await database.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exitCode = 1;
});
