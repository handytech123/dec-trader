$ErrorActionPreference = "Stop"
$target = "D:\CFIE\PostgreSQL"
$junctionPath = "C:\Program Files\PostgreSQL\17\data"
$expectedActiveData = "E:\CFIE\PostgreSQL\data"
$serviceName = "postgresql-x64-17"
$expectedSerial = "WD-WMC6Y0P277AL"
$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$runtimeRoot = Join-Path $workspace ".atl-data\cfie-supervisor"
$logPath = Join-Path $runtimeRoot "postgres-obsolete-d-cleanup.log"

function Write-CleanupLog([string]$Message) {
  $line = "{0} {1}" -f ([DateTime]::UtcNow.ToString("o")), $Message
  Add-Content -LiteralPath $logPath -Value $line -Encoding utf8
  Write-Host $line
}

[IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = [Security.Principal.WindowsPrincipal]::new($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  $child = Start-Process -FilePath "powershell.exe" -Verb RunAs -ArgumentList @(
    "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ('"{0}"' -f $PSCommandPath)
  ) -WindowStyle Hidden -Wait -PassThru
  exit $child.ExitCode
}

try {
  $activePartition = Get-Partition -DriveLetter E
  $activeDisk = Get-Disk -Number $activePartition.DiskNumber
  if ($activeDisk.SerialNumber.Trim() -ne $expectedSerial -or $activeDisk.HealthStatus -ne "Healthy" -or $activeDisk.OperationalStatus -notcontains "Online") {
    throw "The active E: CFIE disk is not the validated healthy disk"
  }
  $junction = Get-Item -LiteralPath $junctionPath -Force
  if ($junction.LinkType -ne "Junction" -or ($junction.Target -join ";") -ne $expectedActiveData) {
    throw "The active PostgreSQL junction does not point exactly to E:"
  }
  $service = Get-CimInstance Win32_Service -Filter "Name='$serviceName'"
  if ($null -eq $service -or $service.State -ne "Running" -or $service.PathName -match 'D:\\CFIE') {
    throw "PostgreSQL is not safely running independently of D:"
  }
  & "C:\Program Files\PostgreSQL\17\bin\pg_isready.exe" -h 127.0.0.1 -p 5432 | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "The active E: PostgreSQL instance is not accepting connections" }
  $health = Invoke-RestMethod -Uri "http://127.0.0.1:4173/api/health" -TimeoutSec 15
  if ($health.status -ne "HEALTHY" -or [int64]$health.databaseSizeBytes -gt 1GB) {
    throw "The fresh E: database has not passed the small healthy-database gate"
  }

  $resolvedTarget = [IO.Path]::GetFullPath($target).TrimEnd('\')
  if ($resolvedTarget -ne "D:\CFIE\PostgreSQL") { throw "Resolved cleanup target is not the authorized directory" }
  if (-not (Test-Path -LiteralPath $resolvedTarget -PathType Container)) {
    Write-CleanupLog "Obsolete D: PostgreSQL directory is already absent."
    exit 0
  }
  $targetItem = Get-Item -LiteralPath $resolvedTarget -Force
  if ($targetItem.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw "Refusing to delete an obsolete target that is a reparse point"
  }
  $versionPath = Join-Path $resolvedTarget "data\PG_VERSION"
  if (-not (Test-Path -LiteralPath $versionPath -PathType Leaf) -or (Get-Content -LiteralPath $versionPath -Raw).Trim() -ne "17") {
    throw "The exact D: cleanup target is not the expected obsolete PostgreSQL 17 tree"
  }
  $usingD = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'D:\\CFIE\\PostgreSQL' })
  if ($usingD.Count -gt 0) { throw "A process still references the obsolete D: PostgreSQL tree" }

  $freeBefore = (Get-Volume -DriveLetter D).SizeRemaining
  Write-CleanupLog "Validated healthy fresh E: database; removing only D:\CFIE\PostgreSQL. Other D: and all Z: content are preserved."
  & takeown.exe /F $resolvedTarget /R /D Y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not take ownership of the exact obsolete D: target" }
  & icacls.exe $resolvedTarget /reset /T /C /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not reset ACLs on the exact obsolete D: target" }
  & icacls.exe $resolvedTarget /grant:r "$($identity.Name):(OI)(CI)F" /T /C /Q | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not grant cleanup access to the exact obsolete D: target" }
  Remove-Item -LiteralPath $resolvedTarget -Recurse -Force
  if (Test-Path -LiteralPath $resolvedTarget) { throw "The obsolete D: PostgreSQL directory still exists after deletion" }
  $freeAfter = (Get-Volume -DriveLetter D).SizeRemaining
  Write-CleanupLog ("D_CLEANUP_COMPLETE freeBeforeGiB={0} freeAfterGiB={1} reclaimedGiB={2}" -f `
    ([math]::Round($freeBefore / 1GB, 2)),
    ([math]::Round($freeAfter / 1GB, 2)),
    ([math]::Round(($freeAfter - $freeBefore) / 1GB, 2)))
} catch {
  Write-CleanupLog ("D_CLEANUP_FAILED: {0}" -f $_.Exception.Message)
  throw
}
