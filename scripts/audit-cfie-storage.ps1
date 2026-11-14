param(
  [string]$Database = "cfie_research",
  [string]$Role = "cfie_app",
  [string]$HostName = $(if ([string]::IsNullOrWhiteSpace($env:CFIE_DATABASE_HOST)) { "127.0.0.1" } else { $env:CFIE_DATABASE_HOST }),
  [int]$Port = 5432,
  [string]$OutputPath = ""
)

$ErrorActionPreference = "Stop"

if ($Database -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { throw "Database name is invalid" }
if ($Role -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { throw "Role name is invalid" }
if ($HostName -notmatch '^[A-Za-z0-9.-]+$') { throw "Database host is invalid" }
if ($Port -lt 1 -or $Port -gt 65535) { throw "Port must be between 1 and 65535" }

$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$workspaceProfile = Split-Path (Split-Path (Split-Path $workspace -Parent) -Parent) -Parent
$secretCandidates = @(
  (Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"),
  (Join-Path $workspaceProfile "AppData\Local\CFIE\cfie-postgres-password.dpapi"),
  (Join-Path $workspace ".atl-data\secrets\cfie-postgres-password.dpapi")
)
$secretPath = $secretCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ([string]::IsNullOrWhiteSpace($secretPath)) {
  throw "Protected CFIE PostgreSQL credential is missing"
}

$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
if (-not (Test-Path -LiteralPath $psql)) { throw "PostgreSQL psql was not found" }

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
  $stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
  $OutputPath = Join-Path $workspace "artifacts\storage-audit\cfie-storage-audit-$stamp.json"
} elseif (-not [System.IO.Path]::IsPathRooted($OutputPath)) {
  $OutputPath = Join-Path $workspace $OutputPath
}
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputPath)
$outputDirectory = Split-Path -Parent $resolvedOutput
[System.IO.Directory]::CreateDirectory($outputDirectory) | Out-Null

$sql = @'
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '180s';
WITH relation_sizes AS (
  SELECT schemaname,
         relname,
         pg_total_relation_size(relid) AS total_bytes,
         pg_relation_size(relid) AS heap_bytes,
         pg_indexes_size(relid) AS index_bytes,
         pg_total_relation_size(relid) - pg_relation_size(relid) - pg_indexes_size(relid) AS toast_bytes,
         n_live_tup,
         n_dead_tup,
         seq_scan,
         idx_scan
  FROM pg_stat_user_tables
  ORDER BY pg_total_relation_size(relid) DESC
  LIMIT 30
), index_sizes AS (
  SELECT schemaname,
         relname,
         indexrelname,
         pg_relation_size(indexrelid) AS bytes,
         idx_scan
  FROM pg_stat_user_indexes
  ORDER BY pg_relation_size(indexrelid) DESC
  LIMIT 30
), raw_profile AS (
  SELECT count(*) AS objects,
         min(created_at) AS oldest_at,
         max(created_at) AS newest_at,
         sum(compressed_bytes) AS compressed_bytes,
         sum(uncompressed_bytes) AS uncompressed_bytes
  FROM raw_objects
), retention_profile AS (
  SELECT count(*) AS runs,
         coalesce(sum(objects_deleted), 0) AS objects_deleted,
         coalesce(sum(compressed_bytes_deleted), 0) AS compressed_bytes_deleted,
         max(executed_at) AS latest_run_at
  FROM raw_retention_runs
)
SELECT json_build_object(
  'database', current_database(),
  'databaseBytes', pg_database_size(current_database()),
  'capturedAt', now(),
  'rawObjects', (SELECT row_to_json(raw_profile) FROM raw_profile),
  'retention', (SELECT row_to_json(retention_profile) FROM retention_profile),
  'topRelations', (SELECT coalesce(json_agg(relation_sizes), '[]'::json) FROM relation_sizes),
  'topIndexes', (SELECT coalesce(json_agg(index_sizes), '[]'::json) FROM index_sizes)
)::text;
COMMIT;
'@

$secure = ConvertTo-SecureString ((Get-Content -LiteralPath $secretPath -Raw).Trim())
$credential = [System.Management.Automation.PSCredential]::new($Role, $secure)
$previousPassword = $env:PGPASSWORD
try {
  $env:PGPASSWORD = $credential.GetNetworkCredential().Password
  $result = $sql | & $psql --host=$HostName --port=$Port --username=$Role --dbname=$Database `
    --no-psqlrc --quiet --tuples-only --no-align --set=ON_ERROR_STOP=1
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL storage audit failed with exit code $LASTEXITCODE" }
} finally {
  if ($null -eq $previousPassword) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  else { $env:PGPASSWORD = $previousPassword }
  $credential = $null
  $secure = $null
}

$jsonLine = (@($result | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }) -join "")
if ([string]::IsNullOrWhiteSpace($jsonLine)) { throw "PostgreSQL storage audit returned no result" }
$report = $jsonLine | ConvertFrom-Json
$databaseDrive = Get-PSDrive -Name "D" -ErrorAction SilentlyContinue
$document = [ordered]@{
  authority = "READ_ONLY_STORAGE_AUDIT"
  capturedAt = (Get-Date).ToUniversalTime().ToString("o")
  databaseHost = $HostName
  databasePort = $Port
  database = $report.database
  databaseBytes = [long]$report.databaseBytes
  databaseVolumeFreeBytes = if ($null -eq $databaseDrive) { $null } else { [long]$databaseDrive.Free }
  rawObjects = $report.rawObjects
  retention = $report.retention
  topRelations = $report.topRelations
  topIndexes = $report.topIndexes
}
$document | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $resolvedOutput -Encoding utf8
Write-Output $resolvedOutput

