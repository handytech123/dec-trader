param(
  [string]$Source = "E:\CFIE\PostgreSQL\data",
  [string]$Destination = "D:\CFIE\PostgreSQL\data"
)

$ErrorActionPreference = "Stop"
$serviceName = "postgresql-x64-17"
$taskName = "CFIE Read-Only Supervisor"
$junctionPath = "C:\Program Files\PostgreSQL\17\data"
$postgresBin = "C:\Program Files\PostgreSQL\17\bin"
$expectedSourceSerial = "WD-WMC6Y0P277AL"
$expectedDestinationSerial = "0025_38B6_31A6_07B2."
$expectedDestinationModel = "Samsung SSD 980 PRO 2TB"
$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$runtimeRoot = Join-Path $workspace ".atl-data\cfie-supervisor"
$logPath = Join-Path $runtimeRoot "postgres-fresh-to-d.log"

function Write-MoveLog([string]$Message) {
  $line = "{0} {1}" -f ([DateTime]::UtcNow.ToString("o")), $Message
  Add-Content -LiteralPath $logPath -Value $line -Encoding utf8
  Write-Host $line
}

function Stop-ProcessTree([int]$TargetProcessId) {
  $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$TargetProcessId" -ErrorAction SilentlyContinue)
  foreach ($child in $children) { Stop-ProcessTree -TargetProcessId ([int]$child.ProcessId) }
  Stop-Process -Id $TargetProcessId -Force -ErrorAction SilentlyContinue
}

function Get-TreeSummary([string]$Path) {
  $files = @(Get-ChildItem -LiteralPath $Path -File -Recurse -Force -ErrorAction Stop)
  [pscustomobject]@{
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
  $plainBytes = [Security.Cryptography.ProtectedData]::Unprotect(
    $protectedBytes,
    $null,
    [Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  try { return [Text.Encoding]::Unicode.GetString($plainBytes) }
  finally {
    [Array]::Clear($plainBytes, 0, $plainBytes.Length)
    [Array]::Clear($protectedBytes, 0, $protectedBytes.Length)
  }
}

[IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $child = Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList @(
    "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ('"{0}"' -f $PSCommandPath),
    "-Source", ('"{0}"' -f $Source), "-Destination", ('"{0}"' -f $Destination)
  ) -WindowStyle Hidden -Wait -PassThru
  exit $child.ExitCode
}

$junctionChanged = $false
try {
  if ($Source -ne "E:\CFIE\PostgreSQL\data" -or $Destination -ne "D:\CFIE\PostgreSQL\data") {
    throw "Refusing unexpected PostgreSQL source or destination"
  }
  if (-not (Test-Path -LiteralPath (Join-Path $Source "PG_VERSION") -PathType Leaf) -or
      (Get-Content -LiteralPath (Join-Path $Source "PG_VERSION") -Raw).Trim() -ne "17") {
    throw "The E: source is not a PostgreSQL 17 cluster"
  }
  if (Test-Path -LiteralPath $Destination) {
    throw "The D: destination already exists; refusing to merge or overwrite it"
  }

  $sourcePartition = Get-Partition -DriveLetter E
  $sourceDisk = Get-Disk -Number $sourcePartition.DiskNumber
  $destinationPartition = Get-Partition -DriveLetter D
  $destinationDisk = Get-Disk -Number $destinationPartition.DiskNumber
  if ($sourceDisk.SerialNumber.Trim() -ne $expectedSourceSerial -or $sourceDisk.HealthStatus -ne "Healthy" -or $sourceDisk.OperationalStatus -notcontains "Online") {
    throw "E: is not the validated healthy source disk"
  }
  if ($destinationDisk.SerialNumber.Trim() -ne $expectedDestinationSerial -or
      $destinationDisk.Model.Trim() -ne $expectedDestinationModel -or
      $destinationDisk.HealthStatus -ne "Healthy" -or $destinationDisk.OperationalStatus -notcontains "Online") {
    throw "D: is not the validated healthy Samsung 980 PRO destination"
  }
  $junction = Get-Item -LiteralPath $junctionPath -Force
  if ($junction.LinkType -ne "Junction" -or ($junction.Target -join ";") -ne $Source) {
    throw "The live PostgreSQL junction does not point exactly to E:"
  }

  $destinationFree = (Get-Volume -DriveLetter D).SizeRemaining
  if ($destinationFree -lt 100GB) {
    throw "D: lacks the required 100 GiB minimum safety headroom"
  }
  Write-MoveLog "Validated D: Samsung serial=$expectedDestinationSerial freeBytes=$destinationFree."

  $supervisors = @(Get-CimInstance Win32_Process | Where-Object {
    $_.Name -eq "powershell.exe" -and
    $_.CommandLine -match '-File\s+"C:\\Users\\Luis\\Documents\\ChatGPT\\dex trader\\scripts\\run-cfie-supervisor\.ps1"'
  })
  Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  foreach ($supervisor in $supervisors) { Stop-ProcessTree -TargetProcessId ([int]$supervisor.ProcessId) }
  Start-Sleep -Seconds 2
  Write-MoveLog "Research-only supervisor and workers stopped."

  $service = Get-Service -Name $serviceName
  if ($service.Status -ne "Stopped") {
    Stop-Service -Name $serviceName
    $service.WaitForStatus("Stopped", [TimeSpan]::FromMinutes(5))
  }
  & takeown.exe /F $Source /R /D Y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not take ownership of the stopped E: cluster" }
  & icacls.exe $Source /reset /T /C /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not reset ACLs on the stopped E: cluster" }
  & icacls.exe $Source /inheritance:r /grant:r "SYSTEM:F" "BUILTIN\Administrators:F" "$($identity.Name):F" "NT AUTHORITY\NETWORK SERVICE:F" /T /C /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not establish direct permissions on the stopped E: cluster" }
  & icacls.exe $Source /grant "SYSTEM:(OI)(CI)F" "BUILTIN\Administrators:(OI)(CI)F" "$($identity.Name):(OI)(CI)F" "NT AUTHORITY\NETWORK SERVICE:(OI)(CI)F" /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not establish inheritable permissions on the stopped E: cluster" }
  $controlState = & (Join-Path $postgresBin "pg_controldata.exe") $Source | Select-String "Database cluster state"
  if ($controlState.Line -notmatch "shut down") { throw "E: cluster did not reach clean shutdown" }
  $checksumState = & (Join-Path $postgresBin "pg_controldata.exe") $Source | Select-String "Data page checksum version"
  if ($checksumState.Line -notmatch ":\s+1\s*$") { throw "E: cluster does not have data checksums enabled" }
  $sourceSummary = Get-TreeSummary -Path $Source
  if ($destinationFree -lt ($sourceSummary.Bytes + 100GB)) {
    throw "D: lacks the source size plus 100 GiB safety headroom"
  }

  [IO.Directory]::CreateDirectory((Split-Path -Parent $Destination)) | Out-Null
  $robocopyLog = Join-Path $runtimeRoot "postgres-fresh-to-d-robocopy.log"
  Write-MoveLog "Copying the clean stopped cluster to D:. E: remains unchanged for rollback."
  & robocopy.exe $Source $Destination /MIR /COPYALL /DCOPY:DAT /R:2 /W:3 /MT:8 /J /XJ /NP /TEE "/LOG+:$robocopyLog"
  $copyExit = $LASTEXITCODE
  if ($copyExit -ge 8) { throw "Robocopy failed with exit code $copyExit" }
  $destinationSummary = Get-TreeSummary -Path $Destination
  if ($destinationSummary.Files -ne $sourceSummary.Files -or $destinationSummary.Bytes -ne $sourceSummary.Bytes) {
    throw "D: copy does not match E: file count and byte count"
  }
  $destinationChecksums = & (Join-Path $postgresBin "pg_controldata.exe") $Destination | Select-String "Data page checksum version"
  if ($destinationChecksums.Line -notmatch ":\s+1\s*$") { throw "D: copy does not report checksum version 1" }

  Write-MoveLog "Repointing the fixed PostgreSQL junction from E: to D:."
  [IO.Directory]::Delete($junctionPath, $false)
  if (Test-Path -LiteralPath $junctionPath) { throw "Could not remove the E: junction" }
  New-Item -ItemType Junction -Path $junctionPath -Target $Destination | Out-Null
  $junctionChanged = $true

  Start-Service -Name $serviceName
  (Get-Service -Name $serviceName).WaitForStatus("Running", [TimeSpan]::FromMinutes(5))
  $ready = & (Join-Path $postgresBin "pg_isready.exe") -h 127.0.0.1 -p 5432
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL readiness failed on D: $ready" }

  $secretCandidates = @(
    (Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"),
    (Join-Path $workspace ".atl-data\secrets\cfie-postgres-password.dpapi")
  )
  $secretPath = $secretCandidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
  if ([string]::IsNullOrWhiteSpace($secretPath)) { throw "Protected CFIE PostgreSQL credential is missing" }
  $password = Read-DpapiPassword -SecretPath $secretPath
  try {
    $env:PGPASSWORD = $password
    $verification = & (Join-Path $postgresBin "psql.exe") -h 127.0.0.1 -p 5432 -U cfie_app -d cfie_research -X -At -v ON_ERROR_STOP=1 -c "select current_database(), pg_database_size(current_database()), count(*) from pg_catalog.pg_tables where schemaname='public' group by current_database();"
    if ($LASTEXITCODE -ne 0 -or $verification -notmatch '^cfie_research\|\d+\|[1-9]\d*$') {
      throw "Semantic verification failed on D: $verification"
    }
  } finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    $password = $null
  }

  Start-ScheduledTask -TaskName $taskName
  Write-MoveLog "MOVE_COMPLETE verification=$verification; PostgreSQL and supervisor started on D:. E: remains intact."
} catch {
  Write-MoveLog ("MOVE_FAILED: {0}" -f $_.Exception.Message)
  Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
  if ($junctionChanged) {
    if (Test-Path -LiteralPath $junctionPath) { [IO.Directory]::Delete($junctionPath, $false) }
    New-Item -ItemType Junction -Path $junctionPath -Target $Source | Out-Null
  }
  Start-Service -Name $serviceName -ErrorAction SilentlyContinue
  Start-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  throw
}
