BEGIN;

CREATE TABLE revenue_buyback_fundamentals (
  fundamental_snapshot_id text PRIMARY KEY,
  provider text NOT NULL,
  protocol_slug text NOT NULL,
  protocol_name text NOT NULL,
  candidate_mint text NOT NULL,
  coingecko_id text NOT NULL,
  symbol text NOT NULL,
  category text NOT NULL,
  observed_at utc_timestamp NOT NULL,
  protocol_revenue_30d_usd numeric(38, 8) NOT NULL CHECK (protocol_revenue_30d_usd > 0),
  protocol_revenue_prior_30d_usd numeric(38, 8) NOT NULL CHECK (protocol_revenue_prior_30d_usd > 0),
  reported_buyback_30d_usd numeric(38, 8) NOT NULL CHECK (reported_buyback_30d_usd > 0),
  reported_buyback_prior_30d_usd numeric(38, 8) NOT NULL CHECK (reported_buyback_prior_30d_usd > 0),
  circulating_market_cap_usd numeric(38, 8) NOT NULL CHECK (circulating_market_cap_usd > 0),
  token_price_usd numeric(38, 18) NOT NULL CHECK (token_price_usd > 0),
  price_return_30d_bps numeric(20, 8) NOT NULL,
  buyback_methodology text NOT NULL,
  source_hash content_hash NOT NULL,
  created_at utc_timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (provider, protocol_slug, observed_at)
);

CREATE INDEX revenue_buyback_fundamentals_latest
  ON revenue_buyback_fundamentals (protocol_slug, observed_at DESC);

CREATE TRIGGER revenue_buyback_fundamentals_immutable
BEFORE UPDATE OR DELETE ON revenue_buyback_fundamentals
FOR EACH ROW EXECUTE FUNCTION reject_published_record_mutation();

COMMIT;
