import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { ResearchDatabase } from "./database.js";
import { RevenueBuybackFundamentalsStore } from "./revenue-buyback-store.js";

const HistoricalFundamentalSchema = z.object({
  provider: z.literal("DEFILLAMA_COINGECKO"),
  protocolSlug: z.string().min(1),
  protocolName: z.string().min(1),
  candidateMint: z.string().min(1),
  coingeckoId: z.string().min(1),
  symbol: z.string().min(1),
  category: z.string().min(1),
  observedAt: z.iso.datetime({ offset: true }),
  protocolRevenue30dUsd: z.number().positive(),
  protocolRevenuePrior30dUsd: z.number().positive(),
  reportedBuyback30dUsd: z.number().positive(),
  reportedBuybackPrior30dUsd: z.number().positive(),
  circulatingMarketCapUsd: z.number().positive(),
  tokenPriceUsd: z.number().positive(),
  priceReturn30dBps: z.number(),
  buybackMethodology: z.string().min(1),
});

const option = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

async function main(): Promise<void> {
  if (!process.argv.includes("--import-revenue-buyback-history"))
    throw new Error("--import-revenue-buyback-history is required");
  const input = option("--input");
  if (!input) throw new Error("--input JSONL file is required");
  const root = process.env.INIT_CWD ?? process.cwd();
  const inputPath = resolve(root, input);
  // The operator-selected file is read-only input and is never modified.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const lines = (await readFile(inputPath, "utf8"))
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
  const records = lines.map((line, index) => {
    try {
      return HistoricalFundamentalSchema.parse(JSON.parse(line) as unknown);
    } catch (error: unknown) {
      throw new Error(
        `invalid historical fundamental at line ${String(index + 1)}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  });
  const identities = new Set<string>();
  for (const record of records) {
    const identity = `${record.provider}:${record.protocolSlug}:${record.observedAt}`;
    if (identities.has(identity)) throw new Error(`duplicate historical identity: ${identity}`);
    identities.add(identity);
  }
  const ordered = [...records].sort(
    (left, right) =>
      Date.parse(left.observedAt) - Date.parse(right.observedAt) ||
      left.protocolSlug.localeCompare(right.protocolSlug),
  );
  const location =
    process.env.CFIE_DATABASE_URL ?? resolve(root, option("--database") ?? ".atl-data/research-db");
  const migrations = new ResearchDatabase(location);
  await migrations.migrate(resolve(root, "infra/postgres/migrations"));
  await migrations.close();
  const store = new RevenueBuybackFundamentalsStore(location);
  try {
    const inserted = await store.persist(ordered);
    process.stdout.write(
      `${JSON.stringify({
        authority: "POINT_IN_TIME_RESEARCH_IMPORT",
        inputPath,
        parsed: ordered.length,
        inserted,
        earliestObservedAt: ordered[0]?.observedAt ?? null,
        latestObservedAt: ordered.at(-1)?.observedAt ?? null,
      })}\n`,
    );
  } finally {
    await store.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
