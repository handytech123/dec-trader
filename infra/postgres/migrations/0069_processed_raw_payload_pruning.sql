BEGIN;

ALTER TABLE raw_objects
  DROP CONSTRAINT raw_objects_check;

ALTER TABLE raw_objects
  ALTER COLUMN payload DROP NOT NULL,
  ADD COLUMN payload_pruned_at utc_timestamp;

ALTER TABLE raw_objects
  ADD CONSTRAINT raw_objects_payload_lifecycle CHECK (
    (payload IS NOT NULL AND payload_pruned_at IS NULL
      AND octet_length(payload) = compressed_bytes)
    OR
    (payload IS NULL AND payload_pruned_at IS NOT NULL)
  );

CREATE INDEX raw_objects_unpruned_created_at
  ON raw_objects (created_at, object_hash)
  WHERE payload IS NOT NULL;

CREATE OR REPLACE FUNCTION guard_raw_retention_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('cfie.retention_prune', true) = 'enabled' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE' AND TG_TABLE_NAME = 'raw_objects' THEN
      RETURN NEW;
    END IF;
  END IF;
  RAISE EXCEPTION 'raw records are immutable outside the controlled retention transaction';
END;
$$;

CREATE TABLE raw_payload_prune_runs (
  prune_run_id text PRIMARY KEY,
  executed_at utc_timestamp NOT NULL,
  maximum_objects integer NOT NULL CHECK (maximum_objects BETWEEN 1 AND 10000),
  objects_pruned integer NOT NULL CHECK (objects_pruned >= 0),
  compressed_bytes_pruned bigint NOT NULL CHECK (compressed_bytes_pruned >= 0)
);

CREATE TRIGGER raw_payload_prune_runs_immutable
  BEFORE UPDATE OR DELETE ON raw_payload_prune_runs
  FOR EACH ROW EXECUTE FUNCTION reject_published_record_mutation();

COMMIT;
