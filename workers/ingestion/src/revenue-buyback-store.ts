import { contentHash, deterministicDomainId } from "@autonomous-trading-lab/domain";
import { createSqlDatabase, type SqlDatabase } from "./database-client.js";
import type { RevenueBuybackFundamental } from "./revenue-buyback-provider.js";

export class RevenueBuybackFundamentalsStore {
  readonly #database: SqlDatabase;

  public constructor(location: string) {
    this.#database = createSqlDatabase(location);
  }

  public async persist(candidates: readonly RevenueBuybackFundamental[]): Promise<number> {
    let inserted = 0;
    for (const candidate of candidates) {
      const sourceHash = contentHash(candidate);
      const result = await this.#database.query(
        `INSERT INTO revenue_buyback_fundamentals
          (fundamental_snapshot_id,provider,protocol_slug,protocol_name,candidate_mint,
           coingecko_id,symbol,category,observed_at,protocol_revenue_30d_usd,
           protocol_revenue_prior_30d_usd,reported_buyback_30d_usd,
           reported_buyback_prior_30d_usd,circulating_market_cap_usd,
           token_price_usd,price_return_30d_bps,buyback_methodology,source_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         ON CONFLICT (provider,protocol_slug,observed_at) DO NOTHING`,
        [
          deterministicDomainId(
            "fundamental_snapshot",
            `${candidate.provider}:${candidate.protocolSlug}:${candidate.observedAt}`,
          ),
          candidate.provider,
          candidate.protocolSlug,
          candidate.protocolName,
          candidate.candidateMint,
          candidate.coingeckoId,
          candidate.symbol,
          candidate.category,
          candidate.observedAt,
          candidate.protocolRevenue30dUsd,
          candidate.protocolRevenuePrior30dUsd,
          candidate.reportedBuyback30dUsd,
          candidate.reportedBuybackPrior30dUsd,
          candidate.circulatingMarketCapUsd,
          candidate.tokenPriceUsd,
          candidate.priceReturn30dBps,
          candidate.buybackMethodology,
          sourceHash,
        ],
      );
      inserted += result.affectedRows ?? 0;
    }
    return inserted;
  }

  public async close(): Promise<void> {
    await this.#database.close();
  }
}
