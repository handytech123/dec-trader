# CFIE storage audit and archival plan

**Status:** Read-only audit complete; archival implementation requires a separate reviewed change  
**Safety authority:** `docs/ENGINEERING_SPEC.md`  
**Audit date:** 2026-10-22

## Current findings

The local `cfie_research` database is approximately 805 GiB. The measured allocation is concentrated
in two relations:

| Relation         |    Total |     Heap |  Indexes | TOAST/payload |
| ---------------- | -------: | -------: | -------: | ------------: |
| `raw_objects`    | 525.9 GB |   4.2 GB |   2.9 GB |      518.8 GB |
| `capital_events` | 276.6 GB | 128.9 GB | 147.6 GB |         35 MB |

`raw_objects` contains about 12.26 million gzip-compressed JSON objects. Their compressed payload is
approximately 501.6 GB and represents approximately 3.16 TB before compression. Approximately 496.2
GB of the compressed bytes are referenced by 469,561 `raw_chain_blocks` rows. This is real research
data, not ordinary dead-row or index bloat.

The existing bounded retention process is working as designed. Thirty-eight audited runs deleted
380,000 eligible objects, but those objects represented only about 68.7 MB of compressed data. Large
objects remain protected by provenance and normalization references. Increasing the deletion batch
size would therefore add risk without materially solving capacity.

Dead-tuple percentages are low on the dominant relations. `VACUUM FULL`, `REINDEX`, or speculative
index removal is not justified by the measurements and could require substantial temporary disk
space. They must not be attempted while the database volume has less than the configured 100 GiB
reserve.

## Immediate operating policy

1. Keep high-volume ingestion paused whenever the database volume has 100 GiB or less free.
2. Keep dashboard, offline research, tests, and paper-only strategy evaluation available.
3. Preserve the verified PostgreSQL backup on `Z:`.
4. Do not run `VACUUM FULL`, `CLUSTER`, bulk `REINDEX`, table rewrites, or destructive retention to
   manufacture free space.
5. Treat displayed logical free space on the thin mirrored `Z:` volume as insufficient evidence of
   physical capacity.

## Proposed archival architecture

Archival must preserve the specification's reproducibility and immutable-audit requirements. The
recommended design is content-addressed cold storage, not deletion-only retention:

1. Select only terminal, fully normalized raw block objects older than an approved cutoff.
2. Export bounded bundles to a staging volume that is not the constrained database disk.
3. Store each payload exactly as its existing `GZIP_JSON_V1` bytes.
4. Produce an immutable manifest containing object hash, media type, encoding, compressed and
   uncompressed sizes, creation time, bundle offset/path, and bundle SHA-256.
5. Verify every object by decompression, byte length, JSON parsing, and recomputation of the
   existing content hash.
6. Copy the bundle and manifest to durable storage, then independently verify the copied bytes.
7. Record archive location and verification evidence in PostgreSQL using an append-only migration.
8. Only in a later explicitly approved transaction, replace hot payload residency while preserving
   hashes, provenance links, and transparent retrieval through the database adapter.
9. Prove restore/replay from the archive before any hot payload is removed.

No archive mutation is implemented by this document. The design intentionally separates export,
verification, registration, and reclamation so a failure cannot silently destroy provenance.

## Required implementation gates

- An ADR selecting archive media: additional local storage, object storage, or cloud drive.
- A threat model for manifest substitution, partial upload, hash collision assumptions, path
  traversal, decompression bombs, credential exposure, and lost archive availability.
- A PostgreSQL migration that represents `HOT` and `ARCHIVED` residency without changing object
  identity.
- Recorded-fixture tests for export, corrupted bundle rejection, missing archive rejection, restore,
  and idempotent retry.
- A dry-run inventory report with exact eligible object and byte counts.
- A full verified backup and restore test before the first reclamation transaction.
- Explicit owner approval for the retention cutoff and archival destination.

## Repeatable audit

Run the read-only audit with:

```powershell
pnpm audit:storage
```

It uses the protected local database credential, opens a read-only transaction, and writes a
timestamped JSON report under `artifacts/storage-audit/`. It does not modify database state.
