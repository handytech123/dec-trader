import type { RawBlock } from "@autonomous-trading-lab/provider-sdk";
import type { ResearchDatabase } from "./database.js";
import { ownerExtractionWaveParallelism } from "./derivation-policy.js";
import { extractSolanaTokenAccountOwners } from "./solana-owner-extraction.js";

export interface OwnerExtractionBatchResult {
  readonly blocksProcessed: number;
  readonly observationsFound: number;
  readonly observationsInserted: number;
  readonly remaining: boolean;
}

export async function runOwnerExtractionBatch(
  database: ResearchDatabase,
  maximumBlocks: number,
  parallelism: number,
  filteredOnly = true,
): Promise<OwnerExtractionBatchResult> {
  if (!Number.isInteger(maximumBlocks) || maximumBlocks < 1 || maximumBlocks > 10_000)
    throw new Error("maximumBlocks must be between 1 and 10000");
  if (!Number.isInteger(parallelism) || parallelism < 1 || parallelism > 16)
    throw new Error("parallelism must be between 1 and 16");
  const hashes = await database.pendingSolanaOwnerExtractionHashes(maximumBlocks, filteredOnly);
  let blocksProcessed = 0;
  let observationsFound = 0;
  let observationsInserted = 0;
  const waveParallelism = ownerExtractionWaveParallelism(parallelism);
  // Raw Solana blocks are large and parsing plus schema validation creates
  // temporary copies. Long-lived async worker loops can retain prior loop
  // frames until the whole batch resolves, eventually exhausting Node's heap.
  // Resolve one bounded wave at a time so every block graph is collectible
  // before the next wave begins while preserving the configured concurrency.
  for (let offset = 0; offset < hashes.length; offset += waveParallelism) {
    const wave = hashes.slice(offset, offset + waveParallelism);
    const results = await Promise.all(
      wave.map(async (hash) => {
        const block = (await database.rawObject(hash)) as RawBlock;
        const filteredSignatures = filteredOnly
          ? await database.finalizedFilteredSignaturesForRawBlock(hash)
          : undefined;
        const observations = extractSolanaTokenAccountOwners(block, filteredSignatures, hash);
        return database.persistSolanaOwnerExtraction(
          hash,
          observations,
          new Date().toISOString(),
          1,
        );
      }),
    );
    for (const result of results) {
      blocksProcessed += 1;
      observationsFound += result.observationCount;
      observationsInserted += result.insertedObservationCount;
    }
  }
  return {
    blocksProcessed,
    observationsFound,
    observationsInserted,
    remaining: (await database.pendingSolanaOwnerExtractionHashes(1, filteredOnly)).length > 0,
  };
}
