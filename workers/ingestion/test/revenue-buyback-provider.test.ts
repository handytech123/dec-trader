import { describe, expect, it } from "vitest";
import {
  collectRevenueBuybackFundamentals,
  type JsonFetcher,
} from "../src/revenue-buyback-provider.js";

const overview = (total30d: number, total60dto30d: number, holdersRevenue: string) => ({
  slug: "raydium-amm",
  name: "Raydium AMM",
  category: "Dexs",
  chains: ["Solana"],
  total30d,
  total60dto30d,
  methodology: { HoldersRevenue: holdersRevenue },
  parentProtocol: "parent#raydium",
});

describe("revenue-buyback fundamentals provider", () => {
  it("joins explicit Solana buybacks, protocol revenue, token identity, and market data", async () => {
    const fetcher: JsonFetcher = async (url) => {
      await Promise.resolve();
      if (url.endsWith("dailyRevenue"))
        return {
          protocols: [
            overview(2_000_000, 1_500_000, "unused"),
            {
              ...overview(500_000, 400_000, "unused"),
              slug: "launchlab",
            },
          ],
        };
      if (url.endsWith("dailyHoldersRevenue"))
        return {
          protocols: [
            overview(1_000_000, 800_000, "Fees allocated to RAY token buybacks."),
            {
              ...overview(250_000, 200_000, "Fees allocated to RAY token buybacks."),
              slug: "launchlab",
            },
            {
              ...overview(10, 10, "Revenue distributed to token stakers."),
              slug: "not-a-buyback",
            },
          ],
        };
      if (url.endsWith("/protocol/raydium"))
        return {
          symbol: "RAY",
          gecko_id: "raydium",
          address: "solana:4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
        };
      if (url.startsWith("https://api.coingecko.com/api/v3/coins/markets"))
        return [
          {
            id: "raydium",
            current_price: 1.75,
            market_cap: 250_000_000,
            price_change_percentage_30d_in_currency: 12.5,
          },
        ];
      throw new Error(`unexpected URL: ${url}`);
    };

    await expect(
      collectRevenueBuybackFundamentals({
        observedAt: "2026-10-26T20:00:00.000Z",
        fetcher,
      }),
    ).resolves.toEqual([
      {
        provider: "DEFILLAMA_COINGECKO",
        protocolSlug: "token:raydium",
        protocolName: "RAY buyback programs",
        candidateMint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
        coingeckoId: "raydium",
        symbol: "RAY",
        category: "Dexs",
        observedAt: "2026-10-26T20:00:00.000Z",
        protocolRevenue30dUsd: 2_500_000,
        protocolRevenuePrior30dUsd: 1_900_000,
        reportedBuyback30dUsd: 1_250_000,
        reportedBuybackPrior30dUsd: 1_000_000,
        circulatingMarketCapUsd: 250_000_000,
        tokenPriceUsd: 1.75,
        priceReturn30dBps: 1_250,
        buybackMethodology:
          "Fees allocated to RAY token buybacks.\nFees allocated to RAY token buybacks.",
      },
    ]);
  });

  it("returns no candidates when the methodology does not explicitly identify buybacks", async () => {
    const fetcher: JsonFetcher = async (url) => {
      await Promise.resolve();
      if (url.endsWith("dailyRevenue")) return { protocols: [] };
      if (url.endsWith("dailyHoldersRevenue"))
        return { protocols: [overview(1_000, 900, "Fees distributed to token stakers.")] };
      throw new Error(`unexpected URL: ${url}`);
    };
    await expect(collectRevenueBuybackFundamentals({ fetcher })).resolves.toEqual([]);
  });
});
