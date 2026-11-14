import { z } from "zod";

const FeeProtocolSchema = z
  .object({
    slug: z.string().min(1),
    name: z.string().min(1),
    category: z.string().min(1).nullable().optional(),
    chains: z.array(z.string()),
    total30d: z.number().nullable().optional(),
    total60dto30d: z.number().nullable().optional(),
    methodology: z.union([z.record(z.string(), z.string()), z.string()]).optional(),
    parentProtocol: z.string().nullable().optional(),
  })
  .loose();

const FeeOverviewSchema = z.object({ protocols: z.array(z.unknown()) }).loose();

const ProtocolMetadataSchema = z
  .object({
    symbol: z.string().min(1).nullable().optional(),
    gecko_id: z.string().min(1).nullable().optional(),
    address: z.string().min(1).nullable().optional(),
  })
  .loose();

const CoinMarketSchema = z
  .object({
    id: z.string().min(1),
    current_price: z.number().positive().nullable(),
    market_cap: z.number().nonnegative().nullable(),
    price_change_percentage_30d_in_currency: z.number().nullable(),
  })
  .loose();

export type JsonFetcher = (url: string, timeoutMs: number) => Promise<unknown>;

export interface RevenueBuybackFundamental {
  readonly provider: "DEFILLAMA_COINGECKO";
  readonly protocolSlug: string;
  readonly protocolName: string;
  readonly candidateMint: string;
  readonly coingeckoId: string;
  readonly symbol: string;
  readonly category: string;
  readonly observedAt: string;
  readonly protocolRevenue30dUsd: number;
  readonly protocolRevenuePrior30dUsd: number;
  readonly reportedBuyback30dUsd: number;
  readonly reportedBuybackPrior30dUsd: number;
  readonly circulatingMarketCapUsd: number;
  readonly tokenPriceUsd: number;
  readonly priceReturn30dBps: number;
  readonly buybackMethodology: string;
}

async function fetchJson(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "autonomous-trading-lab/0.0.0" },
      signal: controller.signal,
    });
    if (!response.ok)
      throw new Error(`fundamentals provider returned HTTP ${String(response.status)}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function holdersRevenueMethodology(protocol: z.infer<typeof FeeProtocolSchema>): string | null {
  const text =
    typeof protocol.methodology === "object"
      ? protocol.methodology.HoldersRevenue?.trim()
      : undefined;
  if (!text || !/\bbuy[ -]?backs?\b/i.test(text)) return null;
  if (/\bbefore\b.*\b20\d{2}\b/i.test(text) && (protocol.total30d ?? 0) === 0) return null;
  return text;
}

function parseFeeProtocols(payload: unknown): readonly z.infer<typeof FeeProtocolSchema>[] {
  return FeeOverviewSchema.parse(payload).protocols.flatMap((candidate) => {
    const parsed = FeeProtocolSchema.safeParse(candidate);
    return parsed.success ? [parsed.data] : [];
  });
}

function metadataSlug(protocol: z.infer<typeof FeeProtocolSchema>): string {
  return protocol.parentProtocol?.startsWith("parent#")
    ? protocol.parentProtocol.slice("parent#".length)
    : protocol.slug;
}

export async function collectRevenueBuybackFundamentals(
  options: {
    readonly observedAt?: string;
    readonly timeoutMs?: number;
    readonly fetcher?: JsonFetcher;
  } = {},
): Promise<readonly RevenueBuybackFundamental[]> {
  const timeoutMs = options.timeoutMs ?? 30_000;
  const fetcher = options.fetcher ?? fetchJson;
  const observedAt = options.observedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(observedAt)))
    throw new Error("observedAt must be an ISO timestamp");
  const overviewUrl =
    "https://api.llama.fi/overview/fees?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true&dataType=";
  const [revenuePayload, holdersPayload] = await Promise.all([
    fetcher(`${overviewUrl}dailyRevenue`, timeoutMs),
    fetcher(`${overviewUrl}dailyHoldersRevenue`, timeoutMs),
  ]);
  const revenue = parseFeeProtocols(revenuePayload);
  const holders = parseFeeProtocols(holdersPayload);
  const revenueBySlug = new Map(revenue.map((protocol) => [protocol.slug, protocol]));
  const eligible = holders.filter(
    (protocol) =>
      protocol.chains.includes("Solana") &&
      protocol.total30d != null &&
      protocol.total30d > 0 &&
      protocol.total60dto30d != null &&
      protocol.total60dto30d > 0 &&
      holdersRevenueMethodology(protocol) !== null,
  );
  const enriched = await Promise.all(
    eligible.map(async (holder) => {
      const matchingRevenue = revenueBySlug.get(holder.slug);
      const revenue30d = matchingRevenue?.total30d;
      const revenuePrior30d = matchingRevenue?.total60dto30d;
      const buyback30d = holder.total30d;
      const buybackPrior30d = holder.total60dto30d;
      if (
        revenue30d === null ||
        revenue30d === undefined ||
        revenue30d <= 0 ||
        revenuePrior30d === null ||
        revenuePrior30d === undefined ||
        revenuePrior30d <= 0 ||
        buyback30d === null ||
        buyback30d === undefined ||
        buyback30d <= 0 ||
        buybackPrior30d === null ||
        buybackPrior30d === undefined ||
        buybackPrior30d <= 0
      )
        return null;
      let metadata: z.infer<typeof ProtocolMetadataSchema>;
      try {
        metadata = ProtocolMetadataSchema.parse(
          await fetcher(
            `https://api.llama.fi/protocol/${encodeURIComponent(metadataSlug(holder))}`,
            timeoutMs,
          ),
        );
      } catch {
        return null;
      }
      if (!metadata.address?.startsWith("solana:") || !metadata.gecko_id || !metadata.symbol)
        return null;
      return {
        holder,
        revenue30d,
        revenuePrior30d,
        buyback30d,
        buybackPrior30d,
        metadata: {
          address: metadata.address,
          geckoId: metadata.gecko_id,
          symbol: metadata.symbol,
        },
      };
    }),
  );
  const identified = enriched.filter((value) => value !== null);
  if (identified.length === 0) return [];
  const ids = [...new Set(identified.map((value) => value.metadata.geckoId))];
  const markets = CoinMarketSchema.array().parse(
    await fetcher(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids.join(","))}&order=market_cap_desc&per_page=250&page=1&sparkline=false&price_change_percentage=30d`,
      timeoutMs,
    ),
  );
  const marketById = new Map(markets.map((market) => [market.id, market]));
  const components = identified.flatMap(
    ({ holder, revenue30d, revenuePrior30d, buyback30d, buybackPrior30d, metadata }) => {
      const market = marketById.get(metadata.geckoId);
      const methodology = holdersRevenueMethodology(holder);
      if (
        market?.market_cap == null ||
        market.market_cap <= 0 ||
        market.current_price == null ||
        market.current_price <= 0 ||
        market.price_change_percentage_30d_in_currency === null ||
        !methodology
      )
        return [];
      return [
        {
          provider: "DEFILLAMA_COINGECKO" as const,
          protocolSlug: holder.slug,
          protocolName: holder.name,
          candidateMint: metadata.address.slice("solana:".length),
          coingeckoId: metadata.geckoId,
          symbol: metadata.symbol.toUpperCase(),
          category: holder.category ?? "unknown",
          observedAt,
          protocolRevenue30dUsd: revenue30d,
          protocolRevenuePrior30dUsd: revenuePrior30d,
          reportedBuyback30dUsd: buyback30d,
          reportedBuybackPrior30dUsd: buybackPrior30d,
          circulatingMarketCapUsd: market.market_cap,
          tokenPriceUsd: market.current_price,
          priceReturn30dBps: market.price_change_percentage_30d_in_currency * 100,
          buybackMethodology: methodology,
        },
      ];
    },
  );
  const grouped = new Map<string, RevenueBuybackFundamental>();
  for (const component of components.sort((left, right) =>
    left.protocolSlug.localeCompare(right.protocolSlug),
  )) {
    const existing = grouped.get(component.candidateMint);
    if (!existing) {
      grouped.set(component.candidateMint, component);
      continue;
    }
    grouped.set(component.candidateMint, {
      ...existing,
      protocolSlug: `token:${existing.coingeckoId}`,
      protocolName: `${existing.symbol} buyback programs`,
      category: existing.category === component.category ? existing.category : "multiple",
      protocolRevenue30dUsd: existing.protocolRevenue30dUsd + component.protocolRevenue30dUsd,
      protocolRevenuePrior30dUsd:
        existing.protocolRevenuePrior30dUsd + component.protocolRevenuePrior30dUsd,
      reportedBuyback30dUsd: existing.reportedBuyback30dUsd + component.reportedBuyback30dUsd,
      reportedBuybackPrior30dUsd:
        existing.reportedBuybackPrior30dUsd + component.reportedBuybackPrior30dUsd,
      buybackMethodology: `${existing.buybackMethodology}\n${component.buybackMethodology}`,
    });
  }
  return [...grouped.values()].sort(
    (left, right) =>
      right.reportedBuyback30dUsd - left.reportedBuyback30dUsd ||
      left.candidateMint.localeCompare(right.candidateMint),
  );
}
