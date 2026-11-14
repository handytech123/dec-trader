BEGIN;

ALTER TABLE chain_normalization_jobs
  DROP CONSTRAINT chain_normalization_jobs_status_check;

ALTER TABLE chain_normalization_jobs
  ADD CONSTRAINT chain_normalization_jobs_status_check
  CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETE', 'FAILED', 'SUPERSEDED'));

COMMIT;
