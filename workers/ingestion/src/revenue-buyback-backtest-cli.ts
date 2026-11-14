import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  runRevenueBuybackWalkForward,
  verifyRevenueBuybackReplay,
  type RevenueBuybackHistoricalObservation,
} from "@autonomous-trading-lab/backtest";
import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import { z } from "zod";

const ObservationSchema = z.object({
  observedAt: z.iso.datetime({ offset: true }),
  candidateMint: z.string().min(1),
  category: z.string().min(1),
  protocolRevenue30dUsd: z.number().positive(),
  protocolRevenuePrior30dUsd: z.number().positive(),
  reportedBuyback30dUsd: z.number().positive(),
  reportedBuybackPrior30dUsd: z.number().positive(),
  circulatingMarketCapUsd: z.number().positive(),
  tokenPriceUsd: z.number().positive(),
  priceReturn30dBps: z.number(),
});

const option = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

const finiteOption = (name: string, fallback: number): number => {
  const value = Number(option(name) ?? fallback);
  if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
  return value;
};

async function main(): Promise<void> {
  if (!process.argv.includes("--run-revenue-buyback-backtest"))
    throw new Error("--run-revenue-buyback-backtest is required");
  const input = option("--input");
  if (!input) throw new Error("--input JSONL file is required");
  const root = process.env.INIT_CWD ?? process.cwd();
  const inputPath = resolve(root, input);
  // Operator-selected, read-only research input.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const observations: RevenueBuybackHistoricalObservation[] = (await readFile(inputPath, "utf8"))
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      try {
        return ObservationSchema.parse(JSON.parse(line) as unknown);
      } catch (error: unknown) {
        throw new Error(`invalid observation at line ${String(index + 1)}`, { cause: error });
      }
    });
  const strategyVersionId = deterministicDomainId(
    "strategy_version",
    "CFIE_REVENUE_BUYBACK_DIVERGENCE:1",
  );
  const ranking = {
    fundamental: {
      strategyVersionId,
      experimentId: deterministicDomainId("experiment", "cfie-revenue-buyback-divergence-v1"),
      inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      requestedInputAtomic: "1000000",
      proposalLifetimeSeconds: 86_400,
      minimumRevenueGrowthRate: 0,
      minimumBuybackGrowthRate: 0,
      exitRevenueGrowthRate: 0,
      exitBuybackGrowthRate: 0,
      maximumMarketCapToAnnualizedBuybacks: 10,
      maximumPricePremiumToRevenueGrowthBps: 0,
    },
    topN: Math.trunc(finiteOption("--top-n", 5)),
    weights: {
      revenueGrowth: 0.25,
      grossBuybackYield: 0.25,
      buybackAcceleration: 0.2,
      categoryRelativeValue: 0.2,
      priceLag: 0.1,
    },
  } as const;
  const config = {
    ranking,
    notionalUsd: finiteOption("--notional-usd", 100),
    developmentFraction: finiteOption("--development-fraction", 0.7),
    costs: [
      { name: "base", costPerSideBps: finiteOption("--base-cost-bps", 100) },
      { name: "stressed", costPerSideBps: finiteOption("--stressed-cost-bps", 250) },
    ],
  } as const;
  const report = runRevenueBuybackWalkForward(observations, config);
  const replay = verifyRevenueBuybackReplay(observations, config);
  const output = { ...report, replay };
  const outputPathOption = option("--output");
  if (outputPathOption) {
    const outputPath = resolve(root, outputPathOption);
    // Operator-selected research artifact; no database or runtime state is modified.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  }
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
