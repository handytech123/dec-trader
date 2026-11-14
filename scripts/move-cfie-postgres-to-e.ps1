param(
  [string]$Source = "D:\CFIE\PostgreSQL\data",
  [string]$Destination = "E:\CFIE\PostgreSQL\data"
)

$ErrorActionPreference = "Stop"
$serviceName = "postgresql-x64-17"
$taskName = "CFIE Read-Only Supervisor"
$expectedSerial = "WD-WMC6Y0P277AL"
$junctionPath = "C:\Program Files\PostgreSQL\17\data"
$postgresBin = "C:\Program Files\PostgreSQL\17\bin"
$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$runtimeRoot = Join-Path $workspace ".atl-data\cfie-supervisor"
$logPath = Join-Path $runtimeRoot "postgres-move-to-e.log"

function Write-MigrationLog([string]$Message) {
  $line = "{0} {1}" -f ([DateTime]::UtcNow.ToString("o")), $Message
  Add-Content -LiteralPath $logPath -Value $line -Encoding utf8
  Write-Host $line
}

function Get-TreeSummary([string]$Path) {
  $files = @(Get-ChildItem -LiteralPath $Path -File -Recurse -Force -ErrorAction Stop)
  return [pscustomobject]@{
    Files = $files.Count
    Bytes = [int64](($files | Measure-Object -Property Length -Sum).Sum)
  }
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
  try {
    return [Text.Encoding]::Unicode.GetString(
      [Security.Cryptography.ProtectedData]::Unprotect(
        $protectedBytes,
        $null,
        [Security.Cryptography.DataProtectionScope]::CurrentUser
      )
    )
  } finally {
    [Array]::Clear($protectedBytes, 0, $protectedBytes.Length)
  }
}

[System.IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $arguments = @(
    "-NoProfile",
    "-ExecutionPolicy", "Bypass",
    "-File", ('"{0}"' -f $PSCommandPath),
    "-Source", ('"{0}"' -f $Source),
    "-Destination", ('"{0}"' -f $Destination)
  )
  Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList $arguments
  exit 0
}

if ($Source -ne "D:\CFIE\PostgreSQL\data") {
  throw "Refusing unexpected PostgreSQL source path: $Source"
}
if ($Destination -ne "E:\CFIE\PostgreSQL\data") {
  throw "Refusing unexpected PostgreSQL destination path: $Destination"
}
if (-not (Test-Path -LiteralPath (Join-Path $Source "PG_VERSION") -PathType Leaf)) {
  throw "PostgreSQL source cluster is missing: $Source"
}
if ((Get-Content -LiteralPath (Join-Path $Source "PG_VERSION") -Raw).Trim() -ne "17") {
  throw "The source cluster is not PostgreSQL 17"
}
$destinationPartition = Get-Partition -DriveLetter E
$destinationDisk = Get-Disk -Number $destinationPartition.DiskNumber
if ($destinationDisk.SerialNumber.Trim() -ne $expectedSerial) {
  throw "E: is not the validated CFIE disk. Found serial $($destinationDisk.SerialNumber.Trim())"
}
if ($destinationDisk.HealthStatus -ne "Healthy" -or $destinationDisk.OperationalStatus -notcontains "Online") {
  throw "E: physical disk is not healthy and online"
}

$sourceSummary = Get-TreeSummary -Path $Source
$destinationSummaryBefore = if (Test-Path -LiteralPath $Destination) {
  if (-not (Test-Path -LiteralPath (Join-Path $Destination "PG_VERSION") -PathType Leaf)) {
    throw "Existing destination is not a PostgreSQL cluster: $Destination"
  }
  if ((Get-Content -LiteralPath (Join-Path $Destination "PG_VERSION") -Raw).Trim() -ne "17") {
    throw "Existing destination is not PostgreSQL 17"
  }
  Get-TreeSummary -Path $Destination
} else {
  [pscustomobject]@{ Files = 0; Bytes = [int64]0 }
}
$destinationVolume = Get-Volume -DriveLetter E
$remainingCopyBytes = [math]::Max(0, $sourceSummary.Bytes - $destinationSummaryBefore.Bytes)
$requiredFreeBytes = $remainingCopyBytes + 100GB
if ($destinationVolume.SizeRemaining -lt $requiredFreeBytes) {
  throw "E: lacks the required source size plus 100 GiB safety headroom"
}

$junction = Get-Item -LiteralPath $junctionPath -Force
if ($junction.LinkType -ne "Junction" -or ($junction.Target -join ";") -ne $Source) {
  throw "PostgreSQL data junction does not point exactly to $Source"
}

Write-MigrationLog "Validated source=$Source files=$($sourceSummary.Files) bytes=$($sourceSummary.Bytes)."
Write-MigrationLog "Validated E: disk serial=$expectedSerial freeBytes=$($destinationVolume.SizeRemaining)."
Write-MigrationLog "Stopping CFIE supervisor if present."
Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

Write-MigrationLog "Stopping PostgreSQL service cleanly."
$service = Get-Service -Name $serviceName
if ($service.Status -ne "Stopped") {
  Stop-Service -Name $serviceName
  $service.WaitForStatus("Stopped", [TimeSpan]::FromMinutes(5))
}
$controlState = & (Join-Path $postgresBin "pg_controldata.exe") $Source |
  Select-String "Database cluster state"
if ($controlState.Line -notmatch "shut down") {
  throw "Source cluster did not reach clean shutdown: $($controlState.Line)"
}
$sourceSummary = Get-TreeSummary -Path $Source
Write-MigrationLog "Post-shutdown source inventory files=$($sourceSummary.Files) bytes=$($sourceSummary.Bytes)."

try {
  [System.IO.Directory]::CreateDirectory((Split-Path -Parent $Destination)) | Out-Null
  Write-MigrationLog "Copying the stopped cluster to E:. D: will not be modified."
  $robocopyLog = Join-Path $runtimeRoot "postgres-move-to-e-robocopy.log"
  & robocopy.exe $Source $Destination /MIR /COPYALL /DCOPY:DAT /R:2 /W:5 /MT:8 /J /XJ /NP /TEE "/LOG+:$robocopyLog"
  $copyExit = $LASTEXITCODE
  if ($copyExit -ge 8) {
    throw "Robocopy failed with exit code $copyExit; see $robocopyLog"
  }

  Write-MigrationLog "Copy completed with robocopy exit code $copyExit; verifying counts and bytes."
  $destinationSummary = Get-TreeSummary -Path $Destination
  if ($destinationSummary.Files -ne $sourceSummary.Files -or $destinationSummary.Bytes -ne $sourceSummary.Bytes) {
    throw "Destination tree mismatch: source files/bytes=$($sourceSummary.Files)/$($sourceSummary.Bytes), destination=$($destinationSummary.Files)/$($destinationSummary.Bytes)"
  }

  $checksumControl = & (Join-Path $postgresBin "pg_controldata.exe") $Destination |
    Select-String "Data page checksum version"
  if ($checksumControl.Line -match ":\s+1\s*$") {
    Write-MigrationLog "Data checksums are already enabled on the stopped E: cluster."
  } else {
    Write-MigrationLog "Enabling data checksums on the stopped E: cluster."
    & (Join-Path $postgresBin "pg_checksums.exe") --enable -D $Destination
    if ($LASTEXITCODE -ne 0) {
      throw "pg_checksums --enable failed with exit code $LASTEXITCODE"
    }
    $checksumControl = & (Join-Path $postgresBin "pg_controldata.exe") $Destination |
      Select-String "Data page checksum version"
  }
  if ($checksumControl.Line -notmatch ":\s+1\s*$") {
    throw "Checksums were not enabled on E:"
  }

  Write-MigrationLog "Repointing the PostgreSQL junction from D: to E:."
  $currentJunction = Get-Item -LiteralPath $junctionPath -Force
  if ($currentJunction.LinkType -ne "Junction" -or ($currentJunction.Target -join ";") -ne $Source) {
    throw "Junction changed unexpectedly before cutover"
  }
  # Windows PowerShell may prompt or traverse a populated junction here.
  # cmd.exe rmdir removes only the junction reparse point.
  & cmd.exe /d /c "rmdir `"$junctionPath`""
  if ($LASTEXITCODE -ne 0 -or (Test-Path -LiteralPath $junctionPath)) {
    throw "Failed to remove the old PostgreSQL data junction"
  }
  New-Item -ItemType Junction -Path $junctionPath -Target $Destination | Out-Null

  Write-MigrationLog "Starting PostgreSQL against E:."
  Start-Service -Name $serviceName
  (Get-Service -Name $serviceName).WaitForStatus("Running", [TimeSpan]::FromMinutes(5))
  $ready = & (Join-Path $postgresBin "pg_isready.exe") -h 127.0.0.1 -p 5432
  if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL readiness failed after E: cutover: $ready"
  }

  $secretPath = Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"
  $password = Read-DpapiPassword -SecretPath $secretPath
  try {
    $env:PGPASSWORD = $password
    $verification = & (Join-Path $postgresBin "psql.exe") `
      -h 127.0.0.1 -p 5432 -U cfie_app -d cfie_research -X -v ON_ERROR_STOP=1 -At `
      -c "select current_database(), pg_database_size(current_database()), (select count(*) from pg_catalog.pg_tables where schemaname='public');"
    if ($LASTEXITCODE -ne 0 -or $verification -notmatch '^cfie_research\|\d+\|\d+$') {
      throw "Semantic database verification failed: $verification"
    }
  } finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    $password = $null
  }

  [Environment]::SetEnvironmentVariable("CFIE_DATABASE_HOST", "127.0.0.1", "User")
  $env:CFIE_DATABASE_HOST = "127.0.0.1"
  Write-MigrationLog "Local database verified ($verification). CFIE_DATABASE_HOST now targets localhost."

  & (Join-Path $workspace "scripts\recover-cfie-service-leases.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "Service lease recovery failed"
  }
  Start-ScheduledTask -TaskName $taskName
  Write-MigrationLog "Supervisor started. D: remains intact for rollback; migration completed."
} catch {
  Write-MigrationLog ("Migration failed: {0}" -f $_.Exception.Message)
  Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
  $current = Get-Item -LiteralPath $junctionPath -Force -ErrorAction SilentlyContinue
  if ($null -eq $current -or $current.LinkType -ne "Junction" -or ($current.Target -join ";") -ne $Source) {
    if ($null -ne $current -and $current.LinkType -eq "Junction") {
      & cmd.exe /d /c "rmdir `"$junctionPath`""
      if ($LASTEXITCODE -ne 0 -or (Test-Path -LiteralPath $junctionPath)) {
        throw "Failed to remove the PostgreSQL data junction during rollback"
      }
    }
    if (-not (Test-Path -LiteralPath $junctionPath)) {
      New-Item -ItemType Junction -Path $junctionPath -Target $Source | Out-Null
    }
  }
  Start-Service -Name $serviceName -ErrorAction SilentlyContinue
  throw
}
