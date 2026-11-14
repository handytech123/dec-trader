import { describe, expect, it } from "vitest";
import { exportRevenueBuybackHistory } from "../src/revenue-buyback-history-export.js";

const startSeconds = Date.parse("2026-01-01T00:00:00.000Z") / 1_000;
const secondsPerDay = 86_400;
const daily = (value: number) =>
  Array.from({ length: 91 }, (_, index) => [startSeconds + index * secondsPerDay, value]);
const market = (startPrice: number) => ({
  prices: Array.from({ length: 91 }, (_, index) => [
    (startSeconds + index * secondsPerDay) * 1_000,
    startPrice + index,
  ]),
  market_caps: Array.from({ length: 91 }, (_, index) => [
    (startSeconds + index * secondsPerDay) * 1_000,
    1_000_000 + index,
  ]),
});

describe("revenue-buyback history export", () => {
  it("builds complete rolling windows only after the documented program start", async () => {
    const exported = await exportRevenueBuybackHistory(
      {
        sources: [
          {
            protocolSlug: "example",
            protocolName: "Example",
            candidateMint: "mint",
            coingeckoId: "example-token",
            symbol: "EX",
            category: "Launchpad",
            buybackMethodology: "80% of revenue funds token buybacks.",
            programActiveFrom: "2026-03-05T00:00:00.000Z",
          },
        ],
      },
      {
        exportedAt: "2026-10-26T00:00:00.000Z",
        fetcher: async (url) => {
          await Promise.resolve();
          if (url.includes("dailyRevenue")) return { totalDataChart: daily(100) };
          if (url.includes("dailyHoldersRevenue")) return { totalDataChart: daily(80) };
          if (url.includes("market_chart")) return market(10);
          throw new Error(`unexpected ${url}`);
        },
      },
    );
    expect(exported.records[0]?.observedAt).toBe("2026-03-05T23:59:59.000Z");
    expect(exported.records[0]?.protocolRevenue30dUsd).toBe(3_000);
    expect(exported.records[0]?.reportedBuyback30dUsd).toBe(2_400);
    expect(exported.provenance.recordCount).toBe(exported.records.length);
    expect(exported.provenance.recordSha256).toHaveLength(64);
  });

  it("rejects a methodology that does not explicitly say buyback", async () => {
    await expect(
      exportRevenueBuybackHistory({
        sources: [
          {
            protocolSlug: "example",
            protocolName: "Example",
            candidateMint: "mint",
            coingeckoId: "example-token",
            symbol: "EX",
            category: "Launchpad",
            buybackMethodology: "Revenue goes to holders.",
            programActiveFrom: "2026-01-01T00:00:00.000Z",
          },
        ],
      }),
    ).rejects.toThrow();
  });
});
