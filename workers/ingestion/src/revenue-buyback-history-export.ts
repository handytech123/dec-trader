import { createHash } from "node:crypto";
import { z } from "zod";
import type { JsonFetcher, RevenueBuybackFundamental } from "./revenue-buyback-provider.js";

const HistoryChartSchema = z.object({
  totalDataChart: z.array(z.tuple([z.number().int().nonnegative(), z.number().nonnegative()])),
});

const MarketChartSchema = z.object({
  prices: z.array(z.tuple([z.number().int().nonnegative(), z.number().positive()])),
  market_caps: z.array(z.tuple([z.number().int().nonnegative(), z.number().nonnegative()])),
});

export const RevenueBuybackHistoryManifestSchema = z.object({
  sources: z
    .array(
      z.object({
        protocolSlug: z.string().min(1),
        protocolName: z.string().min(1),
        candidateMint: z.string().min(1),
        coingeckoId: z.string().min(1),
        symbol: z.string().min(1),
        category: z.string().min(1),
        buybackMethodology: z.string().regex(/\bbuy[ -]?backs?\b/iu),
        programActiveFrom: z.iso.datetime({ offset: true }),
      }),
    )
    .min(1),
});

export type RevenueBuybackHistoryManifest = z.infer<typeof RevenueBuybackHistoryManifestSchema>;

export interface RevenueBuybackHistoryExport {
  readonly records: readonly RevenueBuybackFundamental[];
  readonly provenance: {
    readonly authority: "POINT_IN_TIME_RESEARCH_EXPORT";
    readonly exportedAt: string;
    readonly manifestSha256: string;
    readonly recordSha256: string;
    readonly sourceCount: number;
    readonly recordCount: number;
    readonly limitations: readonly string[];
  };
}

const dayKey = (milliseconds: number): string => new Date(milliseconds).toISOString().slice(0, 10);

const sha256 = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

function dailyMap(points: readonly (readonly [number, number])[]): Map<string, number> {
  const output = new Map<string, number>();
  for (const [timestamp, value] of points) output.set(dayKey(timestamp * 1_000), value);
  return output;
}

function millisecondDailyMap(points: readonly (readonly [number, number])[]): Map<string, number> {
  const output = new Map<string, number>();
  for (const [timestamp, value] of points) output.set(dayKey(timestamp), value);
  return output;
}

function rollingSum(
  values: ReadonlyMap<string, number>,
  orderedDays: readonly string[],
  endExclusive: number,
  length: number,
): number | null {
  const start = endExclusive - length;
  if (start < 0) return null;
  let total = 0;
  for (let index = start; index < endExclusive; index += 1) {
    const value = values.get(orderedDays.at(index) ?? "");
    if (value === undefined) return null;
    total += value;
  }
  return total;
}

async function defaultFetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "autonomous-trading-lab/0.0.0" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`history provider returned HTTP ${String(response.status)}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function exportRevenueBuybackHistory(
  manifestInput: unknown,
  options: {
    readonly exportedAt?: string;
    readonly timeoutMs?: number;
    readonly fetcher?: JsonFetcher;
  } = {},
): Promise<RevenueBuybackHistoryExport> {
  const manifest = RevenueBuybackHistoryManifestSchema.parse(manifestInput);
  const exportedAt = options.exportedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(exportedAt))) throw new Error("exportedAt must be ISO-8601");
  const timeoutMs = options.timeoutMs ?? 30_000;
  const fetcher = options.fetcher ?? defaultFetchJson;
  const records = (
    await Promise.all(
      manifest.sources.map(async (source): Promise<readonly RevenueBuybackFundamental[]> => {
        const encodedSlug = encodeURIComponent(source.protocolSlug);
        const encodedCoin = encodeURIComponent(source.coingeckoId);
        const [revenuePayload, buybackPayload, marketPayload] = await Promise.all([
          fetcher(
            `https://api.llama.fi/summary/fees/${encodedSlug}?dataType=dailyRevenue`,
            timeoutMs,
          ),
          fetcher(
            `https://api.llama.fi/summary/fees/${encodedSlug}?dataType=dailyHoldersRevenue`,
            timeoutMs,
          ),
          fetcher(
            `https://api.coingecko.com/api/v3/coins/${encodedCoin}/market_chart?vs_currency=usd&days=max&interval=daily`,
            timeoutMs,
          ),
        ]);
        const revenue = dailyMap(HistoryChartSchema.parse(revenuePayload).totalDataChart);
        const buybacks = dailyMap(HistoryChartSchema.parse(buybackPayload).totalDataChart);
        const market = MarketChartSchema.parse(marketPayload);
        const prices = millisecondDailyMap(market.prices);
        const marketCaps = millisecondDailyMap(market.market_caps);
        const days = [...revenue.keys()].sort();
        const activeDay = source.programActiveFrom.slice(0, 10);
        const output: RevenueBuybackFundamental[] = [];
        for (let index = 60; index < days.length; index += 1) {
          const day = days.at(index);
          if (!day || day < activeDay) continue;
          const revenue30d = rollingSum(revenue, days, index + 1, 30);
          const revenuePrior30d = rollingSum(revenue, days, index - 29, 30);
          const buyback30d = rollingSum(buybacks, days, index + 1, 30);
          const buybackPrior30d = rollingSum(buybacks, days, index - 29, 30);
          const price = prices.get(day);
          const marketCap = marketCaps.get(day);
          const priorPrice = prices.get(days.at(index - 30) ?? "");
          if (
            revenue30d === null ||
            revenue30d <= 0 ||
            revenuePrior30d === null ||
            revenuePrior30d <= 0 ||
            buyback30d === null ||
            buyback30d <= 0 ||
            buybackPrior30d === null ||
            buybackPrior30d <= 0 ||
            price === undefined ||
            price <= 0 ||
            marketCap === undefined ||
            marketCap <= 0 ||
            priorPrice === undefined ||
            priorPrice <= 0
          )
            continue;
          output.push({
            provider: "DEFILLAMA_COINGECKO",
            protocolSlug: source.protocolSlug,
            protocolName: source.protocolName,
            candidateMint: source.candidateMint,
            coingeckoId: source.coingeckoId,
            symbol: source.symbol.toUpperCase(),
            category: source.category,
            observedAt: `${day}T23:59:59.000Z`,
            protocolRevenue30dUsd: revenue30d,
            protocolRevenuePrior30dUsd: revenuePrior30d,
            reportedBuyback30dUsd: buyback30d,
            reportedBuybackPrior30dUsd: buybackPrior30d,
            circulatingMarketCapUsd: marketCap,
            tokenPriceUsd: price,
            priceReturn30dBps: (price / priorPrice - 1) * 10_000,
            buybackMethodology: source.buybackMethodology,
          });
        }
        return output;
      }),
    )
  )
    .flat()
    .sort(
      (left, right) =>
        Date.parse(left.observedAt) - Date.parse(right.observedAt) ||
        left.candidateMint.localeCompare(right.candidateMint),
    );
  const identities = new Set<string>();
  for (const record of records) {
    const identity = `${record.candidateMint}:${record.observedAt}`;
    if (identities.has(identity)) throw new Error(`duplicate historical identity: ${identity}`);
    identities.add(identity);
  }
  return {
    records,
    provenance: {
      authority: "POINT_IN_TIME_RESEARCH_EXPORT",
      exportedAt,
      manifestSha256: sha256(manifest),
      recordSha256: sha256(records),
      sourceCount: manifest.sources.length,
      recordCount: records.length,
      limitations: [
        "Protocol-token mappings and buyback activation dates are operator-reviewed inputs.",
        "Provider history may be revised after the original observation date.",
        "Daily series are UTC-aligned and require complete 60-day revenue and buyback windows.",
      ],
    },
  };
}
