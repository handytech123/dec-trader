BEGIN;

ALTER TABLE raw_filtered_transactions
  ALTER COLUMN payload DROP NOT NULL,
  ADD COLUMN payload_pruned_at utc_timestamp;

ALTER TABLE raw_filtered_transactions
  ADD CONSTRAINT raw_filtered_transactions_payload_lifecycle CHECK (
    (payload IS NOT NULL AND payload_pruned_at IS NULL)
    OR (payload IS NULL AND payload_pruned_at IS NOT NULL)
  );

DROP TRIGGER raw_filtered_transactions_immutable ON raw_filtered_transactions;

CREATE OR REPLACE FUNCTION guard_filtered_transaction_payload_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('cfie.retention_prune', true) = 'enabled'
     AND TG_OP = 'UPDATE'
     AND OLD.payload IS NOT NULL
     AND NEW.payload IS NULL
     AND NEW.payload_pruned_at IS NOT NULL
     AND (to_jsonb(OLD) - 'payload' - 'payload_pruned_at') =
         (to_jsonb(NEW) - 'payload' - 'payload_pruned_at') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'filtered transaction records are immutable outside controlled payload pruning';
END;
$$;

CREATE TRIGGER raw_filtered_transactions_payload_lifecycle_guard
  BEFORE UPDATE OR DELETE ON raw_filtered_transactions
  FOR EACH ROW EXECUTE FUNCTION guard_filtered_transaction_payload_mutation();

CREATE INDEX raw_filtered_transactions_unpruned_received
  ON raw_filtered_transactions (received_at, provider_id, filter_id, signature)
  WHERE payload IS NOT NULL;

CREATE TABLE filtered_transaction_payload_prune_runs (
  prune_run_id text PRIMARY KEY,
  executed_at utc_timestamp NOT NULL,
  maximum_transactions integer NOT NULL CHECK (maximum_transactions BETWEEN 1 AND 10000),
  transactions_pruned integer NOT NULL CHECK (transactions_pruned >= 0),
  raw_objects_pruned integer NOT NULL CHECK (raw_objects_pruned >= 0),
  compressed_bytes_pruned bigint NOT NULL CHECK (compressed_bytes_pruned >= 0)
);

CREATE TRIGGER filtered_transaction_payload_prune_runs_immutable
  BEFORE UPDATE OR DELETE ON filtered_transaction_payload_prune_runs
  FOR EACH ROW EXECUTE FUNCTION reject_published_record_mutation();

COMMIT;
