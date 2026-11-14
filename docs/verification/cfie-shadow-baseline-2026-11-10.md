# CFIE authoritative shadow baseline — 2026-11-10

> **Disqualified:** This baseline failed on 2026-11-10. Evidence beginning no later than
> `2026-11-10T18:24:13Z` showed chain freshness above 381 seconds, 108 reconciler RPC or persistence
> failures, recurring market-data incidents, and combined reconciliation and normalization pressure
> above 10,000. Chain staleness later exceeded 1,200 seconds. No proposal or operational evidence
> from this window may be counted toward a later baseline.

## Owner confirmation

The owner confirmed this baseline on 2026-11-10 after the filtered-reconciliation recovery gate was
met. The authoritative observation window begins at:

- America/Chicago: `2026-11-10 08:09:05.489`
- UTC: `2026-11-10T14:09:05.489Z`
- Earliest seven-day completion: `2026-11-17 08:09:05.489 America/Chicago`

This record establishes the observation timestamp only. It does not promote the pipeline, approve
PAPER activity, enable execution, or accept the seven-day result in advance.

## Excluded run

The shadow run beginning `2026-11-07 22:49 America/Chicago` is permanently disqualified. Its
proposals and operational evidence must not be counted in this baseline.

## Baseline-start evidence

At the confirmed start observation:

- filtered reconciliation backlog was 3,810 and below the 4,000 recovery threshold;
- measured backlog slope was -84.16 records per minute with zero consecutive growth samples;
- collection was active and neither backpressure-paused nor emergency-paused;
- reconciliation used the protected four-lane split of three newest and one oldest lane;
- normal reconciliation capacity was 250 records per pass and 20 maximum passes;
- exactly one CFIE Read-Only Supervisor, one `collect-service-cli`, and one reconciler process tree
  were present;
- market age was 1.537 seconds and chain age was 111.439 seconds;
- active market incidents, filtered reconciliation failures, and normalization failures were zero;
- CPU, RAM, pagefile, PostgreSQL latency, and PostgreSQL queue depth were within their safety
  limits;
- PostgreSQL remained on `D:\CFIE\PostgreSQL\data` through the existing C: junction;
- no lock waiters, ungranted locks, expired service leases, expired strategy leases, or PAPER jobs
  were present;
- `CFIE_SHADOW_PIPELINE_REFERENCE` version 2 was `SHADOW_ELIGIBLE`, consumed only `SHADOW`
  snapshots, and emitted proposals only with authority `PAPER_PROPOSAL_ONLY` and thesis
  `SHADOW_PIPELINE_REFERENCE_V2`;
- pipeline runs, simulated activity, fills, positions, signing, and submission activity were zero.

## Acceptance boundary

Only evidence at or after `2026-11-10T14:09:05.489Z` may be counted. At or after the earliest
completion timestamp, the complete seven-day evidence must be reviewed with the owner. Acceptance or
promotion requires a separate explicit owner decision and must never occur automatically.
