import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createSqlDatabase } from "@autonomous-trading-lab/ingestion";
import {
  evaluateReferenceMeanReversionDevelopment,
  evaluateReferenceMomentumDevelopment,
  type ReferenceMeanReversionObservation,
} from "./reference-mean-reversion-backtest.js";

const option = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

async function main(): Promise<void> {
  if (!process.argv.includes("--development-only"))
    throw new Error("reference strategy evidence requires --development-only");
  const location = process.env.CFIE_DATABASE_URL;
  if (!location) throw new Error("CFIE_DATABASE_URL is required");
  const output = resolve(
    process.cwd(),
    option("--output") ?? "artifacts/research/reference-mean-reversion-development.json",
  );
  const database = createSqlDatabase(location);
  try {
    const result = await database.query<{
      observed_at: Date | string;
      reference_price_usd: string;
      return_5m_bps: string | null;
      deviation_from_mean_bps: string | null;
      reference_confidence: string;
      spread_bps: string | null;
      market_regime: string;
    }>(
      `WITH bounds AS (
         SELECT min(observed_at) AS first_at,max(observed_at) AS last_at
         FROM strategy_feature_snapshots WHERE mode='BACKTEST'
       ), development AS (
         SELECT first_at+(last_at-first_at)*0.8 AS cutoff FROM bounds
       )
       SELECT DISTINCT ON (snapshots.observed_at)
              snapshots.observed_at,
              snapshots.features->>'referencePriceUsd' AS reference_price_usd,
              snapshots.features->>'return5mBps' AS return_5m_bps,
              snapshots.features->>'deviationFromMeanBps' AS deviation_from_mean_bps,
              snapshots.features->>'referenceConfidence' AS reference_confidence,
              snapshots.features->>'spreadBps' AS spread_bps,
              snapshots.features->>'marketRegime' AS market_regime
       FROM strategy_feature_snapshots snapshots,development
       WHERE snapshots.mode='BACKTEST'
         AND snapshots.observed_at+interval '15 minutes'<=development.cutoff
         AND snapshots.features->>'referencePriceUsd' IS NOT NULL
       ORDER BY snapshots.observed_at,snapshots.snapshot_id`,
    );
    const observations: ReferenceMeanReversionObservation[] = result.rows.map((row) => ({
      observedAt: new Date(row.observed_at).toISOString(),
      referencePriceUsd: Number(row.reference_price_usd),
      return5mBps: row.return_5m_bps === null ? null : Number(row.return_5m_bps),
      deviationFromMeanBps:
        row.deviation_from_mean_bps === null ? null : Number(row.deviation_from_mean_bps),
      referenceConfidence: Number(row.reference_confidence),
      spreadBps: row.spread_bps === null ? null : Number(row.spread_bps),
      marketRegime: row.market_regime,
    }));
    const commonPolicy = {
      holdingMinutes: 15,
      minimumReferenceConfidence: 0.7,
      maximumSpreadBps: 20,
      baseRoundTripCostBps: 30,
      stressedRoundTripCostBps: 60,
      minimumSampleSize: 100,
      minimumExpectedNetBps: 10,
      minimumProfitFactor: 1.1,
    } as const;
    const meanReversion = evaluateReferenceMeanReversionDevelopment(observations, {
      ...commonPolicy,
      minimumNegativeDeviationBps: 50,
    });
    const momentum = evaluateReferenceMomentumDevelopment(observations, {
      ...commonPolicy,
      minimumPositiveReturn5mBps: 20,
    });
    const analysis = {
      authority: "DEVELOPMENT_RESEARCH_ONLY" as const,
      holdoutAccessed: false,
      meanReversion,
      momentum,
    };
    // The operator-provided destination is the explicit purpose of this offline research CLI.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await mkdir(dirname(output), { recursive: true });
    // The operator-provided destination is the explicit purpose of this offline research CLI.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await writeFile(output, `${JSON.stringify(analysis, null, 2)}\n`, "utf8");
    process.stdout.write(`${JSON.stringify({ output, ...analysis }, null, 2)}\n`);
  } finally {
    await database.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
