BEGIN;

CREATE TABLE revenue_buyback_ranking_runs (
  ranking_run_id text PRIMARY KEY,
  strategy_version_id text NOT NULL REFERENCES strategy_service_definitions(strategy_version_id),
  observed_at utc_timestamp NOT NULL,
  candidate_count integer NOT NULL CHECK (candidate_count >= 0),
  selected_count integer NOT NULL CHECK (selected_count >= 0 AND selected_count <= candidate_count),
  ranking_config jsonb NOT NULL,
  ranked_candidates jsonb NOT NULL,
  excluded_candidates jsonb NOT NULL,
  content_hash content_hash NOT NULL UNIQUE,
  created_at utc_timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (strategy_version_id, observed_at)
);

CREATE INDEX revenue_buyback_ranking_runs_latest
  ON revenue_buyback_ranking_runs (strategy_version_id, observed_at DESC);

CREATE TABLE revenue_buyback_backtest_position_events (
  event_id text PRIMARY KEY,
  position_id text NOT NULL,
  strategy_version_id text NOT NULL REFERENCES strategy_service_definitions(strategy_version_id),
  candidate_mint text NOT NULL,
  evaluation_id text NOT NULL REFERENCES strategy_evaluations(evaluation_id),
  event_type text NOT NULL CHECK (event_type IN ('OPEN','CLOSE')),
  observed_at utc_timestamp NOT NULL,
  token_price_usd numeric(38, 18) NOT NULL CHECK (token_price_usd > 0),
  notional_usd numeric(38, 8) NOT NULL CHECK (notional_usd > 0),
  normalized_token_units numeric(38, 18) NOT NULL CHECK (normalized_token_units > 0),
  modeled_cost_bps numeric(20, 8) NOT NULL CHECK (modeled_cost_bps >= 0),
  realized_pnl_usd numeric(38, 8),
  content_hash content_hash NOT NULL UNIQUE,
  UNIQUE (position_id, event_type),
  CHECK ((event_type = 'CLOSE') = (realized_pnl_usd IS NOT NULL))
);

CREATE INDEX revenue_buyback_backtest_positions_status
  ON revenue_buyback_backtest_position_events (strategy_version_id, candidate_mint, observed_at DESC);

CREATE TRIGGER revenue_buyback_ranking_runs_immutable
BEFORE UPDATE OR DELETE ON revenue_buyback_ranking_runs
FOR EACH ROW EXECUTE FUNCTION reject_published_record_mutation();

CREATE TRIGGER revenue_buyback_backtest_position_events_immutable
BEFORE UPDATE OR DELETE ON revenue_buyback_backtest_position_events
FOR EACH ROW EXECUTE FUNCTION reject_published_record_mutation();

COMMIT;
