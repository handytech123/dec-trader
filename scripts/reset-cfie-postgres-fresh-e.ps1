param(
  [string]$DataDirectory = "E:\CFIE\PostgreSQL\data"
)

$ErrorActionPreference = "Stop"
$serviceName = "postgresql-x64-17"
$taskName = "CFIE Read-Only Supervisor"
$expectedSerial = "WD-WMC6Y0P277AL"
$expectedModel = "WDC WD10EZEX-08WN4A0"
$junctionPath = "C:\Program Files\PostgreSQL\17\data"
$postgresBin = "C:\Program Files\PostgreSQL\17\bin"
$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$runtimeRoot = Join-Path $workspace ".atl-data\cfie-supervisor"
$logPath = Join-Path $runtimeRoot "postgres-fresh-e-reset.log"

function Write-ResetLog([string]$Message) {
  $line = "{0} {1}" -f ([DateTime]::UtcNow.ToString("o")), $Message
  Add-Content -LiteralPath $logPath -Value $line -Encoding utf8
  Write-Host $line
}

function Read-DpapiPassword([string]$SecretPath) {
  Add-Type -AssemblyName System.Security
  $serialized = (Get-Content -LiteralPath $SecretPath -Raw).Trim()
  if ($serialized.Length -eq 0 -or ($serialized.Length % 2) -ne 0 -or $serialized -notmatch '^[0-9a-fA-F]+$') {
    throw "Protected CFIE credential has an invalid format"
  }
  $protectedBytes = [byte[]]::new($serialized.Length / 2)
  for ($index = 0; $index -lt $protectedBytes.Length; $index++) {
    $protectedBytes[$index] = [Convert]::ToByte($serialized.Substring($index * 2, 2), 16)
  }
  $plainBytes = [Security.Cryptography.ProtectedData]::Unprotect(
    $protectedBytes,
    $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  try {
    return [Text.Encoding]::Unicode.GetString($plainBytes)
  } finally {
    [Array]::Clear($plainBytes, 0, $plainBytes.Length)
    [Array]::Clear($protectedBytes, 0, $protectedBytes.Length)
  }
}

function Invoke-PsqlInput([string]$Database, [string]$User, [string]$Password, [string]$Sql) {
  $startInfo = [Diagnostics.ProcessStartInfo]::new()
  $startInfo.FileName = Join-Path $postgresBin "psql.exe"
  $startInfo.Arguments = "-h 127.0.0.1 -p 5432 -U $User -d $Database -X -v ON_ERROR_STOP=1 -At"
  $startInfo.UseShellExecute = $false
  $startInfo.CreateNoWindow = $true
  $startInfo.RedirectStandardInput = $true
  $startInfo.RedirectStandardOutput = $true
  $startInfo.RedirectStandardError = $true
  $startInfo.EnvironmentVariables["PGPASSWORD"] = $Password
  $process = [Diagnostics.Process]::new()
  $process.StartInfo = $startInfo
  if (-not $process.Start()) { throw "Could not start psql" }
  $process.StandardInput.WriteLine($Sql)
  $process.StandardInput.Close()
  $stdout = $process.StandardOutput.ReadToEnd()
  $stderr = $process.StandardError.ReadToEnd()
  $process.WaitForExit()
  if ($process.ExitCode -ne 0) {
    throw "psql failed for database $Database with exit code $($process.ExitCode): $stderr"
  }
  return $stdout.Trim()
}

[IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $arguments = @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-File", ('"{0}"' -f $PSCommandPath),
    "-DataDirectory", ('"{0}"' -f $DataDirectory)
  )
  $child = Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru
  exit $child.ExitCode
}

try {
  if ($DataDirectory -ne "E:\CFIE\PostgreSQL\data") {
    throw "Refusing unexpected PostgreSQL reset target: $DataDirectory"
  }

  $partition = Get-Partition -DriveLetter E
  $disk = Get-Disk -Number $partition.DiskNumber
  if ($disk.SerialNumber.Trim() -ne $expectedSerial -or $disk.Model.Trim() -ne $expectedModel) {
    throw "E: is not the validated CFIE disk (model=$($disk.Model), serial=$($disk.SerialNumber.Trim()))"
  }
  if ($disk.HealthStatus -ne "Healthy" -or $disk.OperationalStatus -notcontains "Online") {
    throw "The validated E: disk is not healthy and online"
  }

  $junction = Get-Item -LiteralPath $junctionPath -Force
  if ($junction.LinkType -ne "Junction" -or ($junction.Target -join ";") -ne $DataDirectory) {
    throw "PostgreSQL data junction does not point exactly to $DataDirectory"
  }
  $service = Get-CimInstance Win32_Service -Filter "Name='$serviceName'"
  if ($null -eq $service -or $service.PathName -notmatch [regex]::Escape($junctionPath)) {
    throw "The PostgreSQL service is missing or does not use the validated junction"
  }

  $profileRoot = Split-Path (Split-Path (Split-Path $workspace -Parent) -Parent) -Parent
  $secretCandidates = @(
    (Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"),
    (Join-Path $profileRoot "AppData\Local\CFIE\cfie-postgres-password.dpapi"),
    (Join-Path $workspace ".atl-data\secrets\cfie-postgres-password.dpapi")
  )
  $secretPath = $secretCandidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
  if ([string]::IsNullOrWhiteSpace($secretPath)) { throw "Protected CFIE PostgreSQL credential is missing" }
  $password = Read-DpapiPassword -SecretPath $secretPath
  if ([string]::IsNullOrWhiteSpace($password)) { throw "Protected CFIE PostgreSQL credential is empty" }

  Write-ResetLog "Validated exact E: disk model=$expectedModel serial=$expectedSerial, junction=$DataDirectory, service=$serviceName."
  Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  $managedWorkers = @(Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and $_.CommandLine -match 'run-cfie-supervisor|collect-service-cli|observe-filtered-solana|reconcile-filtered-solana|derive-service-cli|run-cfie-strategy-research'
  })
  if ($managedWorkers.Count -gt 0) {
    throw "CFIE worker processes remain active after stopping the supervisor task"
  }

  Write-ResetLog "Stopping PostgreSQL cleanly before replacing the authorized E: dataset."
  $serviceController = Get-Service -Name $serviceName
  if ($serviceController.Status -ne "Stopped") {
    Stop-Service -Name $serviceName
    $serviceController.WaitForStatus("Stopped", [TimeSpan]::FromMinutes(5))
  }
  $postgresProcesses = @(Get-CimInstance Win32_Process -Filter "Name='postgres.exe'" | Where-Object {
    $_.CommandLine -match [regex]::Escape($junctionPath) -or $_.CommandLine -match [regex]::Escape($DataDirectory)
  })
  if ($postgresProcesses.Count -gt 0) { throw "PostgreSQL processes remain active for the target cluster" }

  $resolvedTarget = [IO.Path]::GetFullPath($DataDirectory).TrimEnd('\')
  if ($resolvedTarget -ne "E:\CFIE\PostgreSQL\data") { throw "Resolved reset target is not the authorized directory" }
  if (Test-Path -LiteralPath $resolvedTarget) {
    # A prior fresh-cluster attempt can leave service-only ACLs behind. Take
    # ownership only of the already-authorized exact reset target so Windows
    # can remove it without widening access anywhere else on E:.
    & takeown.exe /F $resolvedTarget /R /D Y | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not take ownership of the exact reset target" }
    & icacls.exe $resolvedTarget /reset /T /C /Q | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not reset ACLs on the exact reset target" }
    & icacls.exe $resolvedTarget /grant:r "$($identity.Name):(OI)(CI)F" /T /C /Q | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not grant the reset operator access to the exact reset target" }
    $targetItem = Get-Item -LiteralPath $resolvedTarget -Force
    if ($targetItem.Attributes -band [IO.FileAttributes]::ReparsePoint) {
      throw "Refusing to delete a reparse-point target"
    }
    Write-ResetLog "Irreversible phase: removing only E:\CFIE\PostgreSQL\data. D: and all unrelated files remain untouched."
    Remove-Item -LiteralPath $resolvedTarget -Recurse -Force
  }
  [IO.Directory]::CreateDirectory($resolvedTarget) | Out-Null

  $passwordFile = "C:\cfie-initdb-password-{0}.tmp" -f ([Guid]::NewGuid().ToString("N"))
  try {
    [IO.File]::WriteAllText($passwordFile, $password, [Text.UTF8Encoding]::new($false))
    & icacls.exe $passwordFile /inheritance:r /grant:r "SYSTEM:F" "$($identity.Name):F" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not secure the temporary initdb password file" }
    Write-ResetLog "Initializing a fresh PostgreSQL 17 cluster with data checksums and SCRAM."
    & (Join-Path $postgresBin "initdb.exe") -D $resolvedTarget -U postgres --encoding=UTF8 --data-checksums --auth-local=scram-sha-256 --auth-host=scram-sha-256 "--pwfile=$passwordFile"
    if ($LASTEXITCODE -ne 0) { throw "initdb failed with exit code $LASTEXITCODE" }
  } finally {
    if (Test-Path -LiteralPath $passwordFile) { Remove-Item -LiteralPath $passwordFile -Force }
  }

  $configuration = @"

# CFIE lean research profile, generated by reset-cfie-postgres-fresh-e.ps1
listen_addresses = '127.0.0.1'
port = 5432
password_encryption = 'scram-sha-256'
shared_buffers = '512MB'
effective_cache_size = '4GB'
maintenance_work_mem = '256MB'
checkpoint_timeout = '60min'
checkpoint_completion_target = 0.95
max_wal_size = '32GB'
min_wal_size = '4GB'
wal_compression = on
max_slot_wal_keep_size = '10GB'
temp_file_limit = '20GB'
logging_collector = on
log_directory = 'log'
log_filename = 'postgresql-%Y-%m-%d_%H%M%S.log'
log_min_duration_statement = 5000
"@
  [IO.File]::AppendAllText((Join-Path $resolvedTarget "postgresql.conf"), $configuration, [Text.UTF8Encoding]::new($false))
  $hba = @"
# CFIE localhost-only SCRAM access
host all all 127.0.0.1/32 scram-sha-256
host all all ::1/128 scram-sha-256
host all all 0.0.0.0/0 reject
host all all ::0/0 reject
"@
  [IO.File]::WriteAllText((Join-Path $resolvedTarget "pg_hba.conf"), $hba, [Text.UTF8Encoding]::new($false))

  & icacls.exe $resolvedTarget /inheritance:r /grant:r "SYSTEM:F" "BUILTIN\Administrators:F" "$($identity.Name):F" "NT AUTHORITY\NETWORK SERVICE:F" /T /C /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not grant the PostgreSQL service account access to the fresh cluster" }
  & icacls.exe $resolvedTarget /grant "SYSTEM:(OI)(CI)F" "BUILTIN\Administrators:(OI)(CI)F" "$($identity.Name):(OI)(CI)F" "NT AUTHORITY\NETWORK SERVICE:(OI)(CI)F" /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not establish inheritable PostgreSQL directory permissions" }

  Write-ResetLog "Starting PostgreSQL service against the fresh E: cluster."
  Start-Service -Name $serviceName
  (Get-Service -Name $serviceName).WaitForStatus("Running", [TimeSpan]::FromMinutes(5))
  $ready = & (Join-Path $postgresBin "pg_isready.exe") -h 127.0.0.1 -p 5432
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL readiness failed: $ready" }

  $escapedPassword = $password.Replace("'", "''")
  Invoke-PsqlInput -Database "postgres" -User "postgres" -Password $password -Sql "CREATE ROLE cfie_app LOGIN PASSWORD '$escapedPassword'; ALTER ROLE cfie_app SET statement_timeout = '5min'; CREATE DATABASE cfie_research OWNER cfie_app;" | Out-Null
  Invoke-PsqlInput -Database "cfie_research" -User "postgres" -Password $password -Sql "REVOKE CREATE ON SCHEMA public FROM PUBLIC; GRANT USAGE, CREATE ON SCHEMA public TO cfie_app;" | Out-Null
  $escapedPassword = $null
  if (-not (Test-Path -LiteralPath "HKCU:\Environment")) {
    New-Item -Path "HKCU:\Environment" -Force | Out-Null
  }
  Set-ItemProperty -LiteralPath "HKCU:\Environment" -Name "CFIE_DATABASE_HOST" -Value "127.0.0.1" -Type String
  $env:CFIE_DATABASE_HOST = "127.0.0.1"

  $control = & (Join-Path $postgresBin "pg_controldata.exe") $resolvedTarget
  if (($control | Select-String "Data page checksum version").Line -notmatch ":\s+1\s*$") {
    throw "The fresh cluster does not report checksum version 1"
  }

  Write-ResetLog "Fresh database and least-privilege application role created; starting the research-only supervisor."
  Start-ScheduledTask -TaskName $taskName
  $deadline = [DateTime]::UtcNow.AddMinutes(8)
  $verification = $null
  do {
    Start-Sleep -Seconds 10
    try {
      $verification = Invoke-PsqlInput -Database "cfie_research" -User "cfie_app" -Password $password -Sql "select current_database(), pg_database_size(current_database()), (select count(*) from pg_catalog.pg_tables where schemaname='public');"
    } catch {
      $verification = $null
    }
  } while (($null -eq $verification -or $verification -notmatch '^cfie_research\|\d+\|[1-9]\d*$') -and [DateTime]::UtcNow -lt $deadline)
  if ($null -eq $verification -or $verification -notmatch '^cfie_research\|\d+\|[1-9]\d*$') {
    throw "The supervisor did not finish schema initialization before the validation deadline"
  }

  Write-ResetLog "RESET_COMPLETE verification=$verification checksums=1 supervisorTask=$((Get-ScheduledTask -TaskName $taskName).State)."
} catch {
  Write-ResetLog ("RESET_FAILED: {0}" -f $_.Exception.Message)
  throw
} finally {
  $password = $null
}
