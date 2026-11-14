BEGIN;

CREATE INDEX IF NOT EXISTS capital_events_raw_ref
  ON capital_events (raw_ref, event_id);

COMMIT;
