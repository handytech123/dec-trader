param([string]$ClientAddress)

$ErrorActionPreference = "Stop"
$serviceName = "postgresql-cfie-17"
$dataDirectory = "X:\CFIE\PostgreSQL\data"
$postgresBin = "Z:\CFIE\PostgreSQL\17\bin"
$password = [Console]::In.ReadToEnd().TrimEnd("`r", "`n")
if ([string]::IsNullOrWhiteSpace($password)) { throw "PostgreSQL password input was empty" }
if ($ClientAddress -notmatch '^192\.168\.1\.[0-9]{1,3}$') { throw "Invalid client address" }
if (-not (Test-Path -LiteralPath (Join-Path $dataDirectory "PG_VERSION"))) { throw "Fresh X: cluster is missing PG_VERSION" }

try {
  $postgresqlConf = Join-Path $dataDirectory "postgresql.conf"
  $pgHba = Join-Path $dataDirectory "pg_hba.conf"
  $managedConfiguration = @"

# CFIE lean-storage managed settings
listen_addresses = '127.0.0.1,192.168.1.108'
port = 5432
password_encryption = 'scram-sha-256'
shared_buffers = '512MB'
effective_cache_size = '2GB'
maintenance_work_mem = '256MB'
max_wal_size = '8GB'
min_wal_size = '2GB'
checkpoint_timeout = '15min'
wal_compression = on
max_slot_wal_keep_size = '10GB'
temp_file_limit = '20GB'
logging_collector = on
log_directory = 'log'
log_filename = 'postgresql-%a.log'
log_truncate_on_rotation = on
log_rotation_age = '1d'
log_rotation_size = 0
"@
  if ((Get-Content -LiteralPath $postgresqlConf -Raw) -notmatch '# CFIE lean-storage managed settings') {
    Add-Content -LiteralPath $postgresqlConf -Value $managedConfiguration -Encoding utf8
  }

  $managedHba = @"
# CFIE lean-storage managed access policy
host all all 127.0.0.1/32 scram-sha-256
host all all ::1/128 scram-sha-256
host cfie_research cfie_app $ClientAddress/32 scram-sha-256
host all all 0.0.0.0/0 reject
host all all ::0/0 reject
"@
  Set-Content -LiteralPath $pgHba -Value $managedHba -Encoding ascii

  & icacls.exe $dataDirectory /grant "SYSTEM:(OI)(CI)F" /T /C | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not grant PostgreSQL service access to X: data" }

  Stop-Service -Name $serviceName -Force -ErrorAction Stop
  $imagePath = '"Z:\CFIE\PostgreSQL\17\bin\pg_ctl.exe" runservice -N "postgresql-cfie-17" -D "X:\CFIE\PostgreSQL\data" -w'
  Set-ItemProperty -LiteralPath "HKLM:\SYSTEM\CurrentControlSet\Services\$serviceName" -Name ImagePath -Value $imagePath
  Start-Service -Name $serviceName
  $service = Get-Service -Name $serviceName
  $service.WaitForStatus([ServiceProcess.ServiceControllerStatus]::Running, [TimeSpan]::FromSeconds(30))

  Remove-NetFirewallRule -DisplayName "CFIE PostgreSQL 5432" -ErrorAction SilentlyContinue
  New-NetFirewallRule -DisplayName "CFIE PostgreSQL 5432" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5432 -LocalAddress 192.168.1.108 -RemoteAddress $ClientAddress -Profile Private | Out-Null

  $escaped = $password.Replace("'", "''")
  $roleSql = @"
DO `$cfie`$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cfie_app') THEN
    CREATE ROLE cfie_app LOGIN;
  END IF;
END
`$cfie`$;
ALTER ROLE cfie_app PASSWORD '$escaped';
ALTER ROLE cfie_app SET statement_timeout = '5min';
"@
  $env:PGPASSWORD = $password
  $psql = Join-Path $postgresBin "psql.exe"
  $createdb = Join-Path $postgresBin "createdb.exe"
  $roleSql | & $psql -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1
  if ($LASTEXITCODE -ne 0) { throw "Could not create or update cfie_app" }
  $existsOutput = @(& $psql -h 127.0.0.1 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='cfie_research'")
  $exists = ($existsOutput -join "").Trim()
  if ($LASTEXITCODE -ne 0) { throw "Could not inspect cfie_research" }
  if ($exists -ne "1") {
    & $createdb -h 127.0.0.1 -U postgres -O cfie_app -E UTF8 cfie_research
    if ($LASTEXITCODE -ne 0) { throw "Could not create cfie_research" }
  }
  & $psql -h 127.0.0.1 -U postgres -d cfie_research -v ON_ERROR_STOP=1 -c "REVOKE CREATE ON SCHEMA public FROM PUBLIC; GRANT USAGE, CREATE ON SCHEMA public TO cfie_app;"
  if ($LASTEXITCODE -ne 0) { throw "Could not secure cfie_research public schema" }

  $verification = & $psql -h 127.0.0.1 -U postgres -d cfie_research -tAc "SELECT current_database() || '|' || current_user || '|' || current_setting('password_encryption') || '|' || current_setting('data_checksums');"
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL verification query failed" }
  Write-Output "CFIE_LEAN_POSTGRES_CONFIGURED=$($verification.Trim())"
} finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  $password = $null
}
