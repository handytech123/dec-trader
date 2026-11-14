# CFIE authoritative shadow baseline — 2026-11-13

> **Disqualified:** This baseline failed no later than `2026-11-13T17:20:28Z`
> (`2026-11-13 11:20:28 America/Chicago`). Combined reconciliation and normalization backlog reached
> 4,527, exceeding the required below-4,000 acceptance boundary, with four consecutive growth
> samples and a measured slope of 77.14 records per minute. No proposal or operational evidence from
> this window may be counted toward a later baseline.

## Owner confirmation

The owner explicitly confirmed this baseline after the recovery and throughput gates were met. The
authoritative observation window begins at:

- America/Chicago: `2026-11-13 07:50:44`
- UTC: `2026-11-13T13:50:44Z`
- Earliest seven-day completion: `2026-11-20 07:50:44 America/Chicago`
- Earliest seven-day completion UTC: `2026-11-20T13:50:44Z`

This record establishes the observation timestamp only. It does not promote the pipeline, approve
PAPER activity, enable execution, or accept the seven-day result in advance.

## Permanently excluded runs

The run beginning `2026-11-07 22:49 America/Chicago` and the failed baseline beginning
`2026-11-10 08:09:05.489 America/Chicago` are permanently disqualified. Their proposals and
operational evidence must not be counted in this baseline.

## Baseline-start evidence

At the confirmed start observation:

- authority remained `READ_ONLY_RESEARCH`;
- combined reconciliation and normalization backlog was 1,516, below the 4,000 acceptance threshold,
  and was draining at 70.27 records per minute;
- filtered reconciliation pending was 1,508, normalization pending was 8, and owner extraction
  pending was 144 with an age of 45.945 seconds;
- collection was active and neither backpressure-paused nor emergency-paused;
- reconciliation used the protected four-lane split of three newest and one oldest lane;
- normal reconciliation capacity was 250 records per pass and 20 maximum passes;
- four parser-version-4 normalization workers were running;
- reconciler failures were zero, safety fallback was clear after ten safe samples, and the deriver
  restart count was stable at 31;
- CPU was 62%, free RAM was 25.16 GiB, pagefile usage was 2.5%, PostgreSQL latency was 0.16 ms, and
  PostgreSQL queue depth was zero;
- PostgreSQL was healthy at 236.94 GiB with 463 GiB free and remained on `D:\CFIE\PostgreSQL\data`
  through the existing C: junction;
- collector, lightweight filtered collector, reconciler, deriver, strategy worker, and dashboard
  were running;
- ingestion and filtered collection were not paused.

At the sealing audit on `2026-11-13 07:56:39.738255 America/Chicago`:

- 30 version-2 evaluations were eligible for this baseline;
- all 30 used `SHADOW` snapshots and authority `PAPER_PROPOSAL_ONLY`;
- two proposals had been recorded and both used thesis `SHADOW_PIPELINE_REFERENCE_V2` and the
  validation-only flag;
- paper selections, paper positions, risk verdicts, fills, position events, paper-agent cases,
  paper-agent jobs, and paper-agent runs attributable to this baseline were zero.

## Acceptance boundary

Only evaluations, proposals, and operational evidence at or after `2026-11-13T13:50:44Z` may be
counted. At or after `2026-11-20T13:50:44Z`, the complete seven-day evidence must be reviewed with
the owner. Acceptance or promotion requires a separate explicit owner decision and must never occur
automatically.
