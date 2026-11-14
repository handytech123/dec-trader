# CFIE storage recovery and database cutover

This is an operator checklist for finishing the interrupted storage recovery without risking the
only trusted database copy. It does not authorize live trading. All CFIE activity remains research
and paper-only.

## Non-negotiable gates

- Do not interrupt, reboot, resize, delete, restore, or start database work while the `Z:` to `X:`
  backup copy or a hash/archive verification is active.
- The protected source is `Z:\CFIE\backups\cfie-20261019T032723Z.dump`, expected size `495430185696`
  bytes and SHA-256 `0afde6523acbe77dccc219fa0d1e516a379eeda93f8a5b5c70aa369d01d10913`.
- The destination disk must remain the standalone NTFS volume `X:` with label `CFIE_TRANSFER` and
  physical serial `WD-WCAV58314432`.
- Never remove the `Z:` copy until `X:` passes exact-size, SHA-256, `pg_restore --list`, and a
  complete streamed archive read.
- Never remove the local `D:\CFIE\PostgreSQL\data` cluster until the remote database has passed
  semantic validation, restart durability, authenticated client access, application tests, and
  observed arrival of new rows.
- Preserve unrelated `D:`, `X:`, and `Z:` content. Every removal target must be resolved and
  inspected immediately before removal.

## Gate 1 — backup copy and verification

1. Confirm no `robocopy`, hashing, or archive-verification process is still running.
2. Read the final robocopy summary in `C:\Users\biglou0212\cfie-backup-copy.log`; require zero
   failed files and a successful robocopy exit code.
3. Confirm the destination file has exactly `495430185696` bytes.
4. Calculate SHA-256 on the destination and require the expected digest above.
5. Run PostgreSQL 17 `pg_restore --list` against the `X:` dump and require a successful exit.
6. Stream the complete archive through a read-only validation command and require a successful exit.
   Record command, start/end time, exit code, size, and digest in the migration log.
7. Only after steps 1–6 pass may the identical `Z:` dump be removed. Keep the verified `X:` dump.

## Gate 2 — create mirrored headroom

1. Inventory non-CFIE media on `Z:` and select at least 125–200 GiB that is safe to relocate.
2. Copy selected material to `X:` without deleting the source.
3. Produce source and destination manifests containing relative path, exact byte length,
   modification time, and SHA-256 for every file.
4. Require equal file counts, total bytes, and manifest hashes before removing any source files.
5. Remove only verified source files, then recheck `Z:` logical free space and Storage Spaces
   physical-pool raw free capacity.
6. Require enough raw mirrored capacity for an approximately 806+ GiB database plus restore growth,
   WAL, maintenance, and operating headroom. Logical free space alone is not sufficient.

## Gate 3 — clean remote restore

1. Confirm PostgreSQL service `postgresql-cfie-17` and data directory `Z:\CFIE\PostgreSQL\data`
   refer to the intended instance.
2. Treat every earlier partial restore as disposable; do not validate or promote it.
3. Recreate only the failed remote `cfie_research` database, then restore from the verified `X:`
   archive. Keep the source cluster and backup untouched.
4. Require restore exit code zero and save the complete restore log.
5. Validate against the source baseline:
   - user-table count;
   - database size within an explained tolerance;
   - representative critical table row counts;
   - primary/foreign/unique/check constraint counts;
   - index count and invalid-index count;
   - required extensions and schemas.
6. Restart `postgresql-cfie-17`, repeat the validations, and require identical semantic results.

## Gate 4 — authentication and network boundary

1. Retrieve the existing protected local `cfie_app` password without printing or logging it.
2. Set the remote `cfie_app` password under `scram-sha-256` password encryption.
3. Configure PostgreSQL to listen only on localhost and the server LAN address `192.168.1.108`.
4. Replace migration-time trust rules with a `scram-sha-256` host rule limited to this client's
   exact LAN IP.
5. Restrict Windows Firewall TCP 5432 to this client's exact LAN IP.
6. Restart PostgreSQL and test both allowed access from this client and rejection outside the
   allowlist.

## Gate 5 — application cutover and proof

1. Set the current user's `CFIE_DATABASE_HOST` to `Zitro-Server.local`; do not expose the password
   in command output.
2. Run the repository build, lint, migrations check, no-live safety check, relevant PowerShell
   tests, database integration tests, and strategy/ingestion tests.
3. Re-enable and run `CFIE Read-Only Supervisor` and `CFIE Daily PostgreSQL Backup`.
4. Verify dashboard health and collection-worker leases/logs.
5. Record a remote table's maximum observation timestamp and row count, wait for a normal collection
   interval, and prove both advanced on the remote database.
6. Confirm the application process is connected to `Zitro-Server.local`, not localhost or the `D:`
   source cluster.
7. Remove the one-time restore task only after every preceding gate passes.

## Gate 6 — local cleanup

1. Stop and disable only the obsolete local PostgreSQL service after remote collection is proven
   healthy.
2. Resolve and inspect the exact `D:\CFIE` targets. Remove only obsolete PostgreSQL database
   artifacts; preserve all unrelated `D:` content.
3. Recheck `D:` free space and record what was removed and whether recovery remains possible from
   the verified `X:` dump.

## Abort conditions

Stop immediately and preserve `D:`, `X:`, and `Z:` if any digest, archive read, manifest, restore
exit code, constraint/index check, restart check, authentication test, application test, or new-row
proof fails. Report the exact failing command and observed result; do not proceed to a destructive
gate.
