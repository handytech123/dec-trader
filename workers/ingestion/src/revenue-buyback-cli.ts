import { resolve } from "node:path";
import { ResearchDatabase } from "./database.js";
import { collectRevenueBuybackFundamentals } from "./revenue-buyback-provider.js";
import { RevenueBuybackFundamentalsStore } from "./revenue-buyback-store.js";

const option = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

async function main(): Promise<void> {
  if (!process.argv.includes("--collect-revenue-buyback-fundamentals"))
    throw new Error("--collect-revenue-buyback-fundamentals is required");
  const root = process.env.INIT_CWD ?? process.cwd();
  const location =
    process.env.CFIE_DATABASE_URL ?? resolve(root, option("--database") ?? ".atl-data/research-db");
  const migrations = new ResearchDatabase(location);
  await migrations.migrate(resolve(root, "infra/postgres/migrations"));
  await migrations.close();
  const candidates = await collectRevenueBuybackFundamentals();
  const store = new RevenueBuybackFundamentalsStore(location);
  try {
    const inserted = await store.persist(candidates);
    process.stdout.write(
      `${JSON.stringify({
        authority: "PUBLIC_READ_ONLY_FUNDAMENTALS",
        observed: candidates.length,
        inserted,
        observedAt: candidates[0]?.observedAt ?? null,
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
