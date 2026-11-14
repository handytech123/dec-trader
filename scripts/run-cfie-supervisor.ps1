param(
  [int]$RestartDelaySeconds = 30,
  [int]$StorageWarningFreeGiB = 20,
  [int]$StorageCriticalFreeGiB = 5,
  [ValidateRange(50, 2000)]
  [int]$DatabasePauseFreeGiB = 100,
  [ValidateRange(100, 900)]
  [int]$DatabaseMaximumGiB = 700,
  [ValidateRange(30, 1800)]
  [int]$DatabaseHealthGraceSeconds = 300,
  [ValidateRange(5, 60)]
  [int]$DashboardHealthTimeoutSeconds = 15,
  [ValidateRange(10, 1440)]
  [int]$StorageForecastWindowMinutes = 60,
  [ValidateRange(10, 3600)]
  [int]$FilteredReconciliationIntervalSeconds = 30,
  [ValidateRange(1, 10000)]
  [int]$FilteredReconciliationBatchSize = 250,
  [ValidateRange(1, 20)]
  [int]$FilteredReconciliationParallelBlocks = 4,
  [ValidateRange(1, 20)]
  [int]$FilteredReconciliationNewestParallelBlocks = 3,
  [ValidateRange(0, 20)]
  [int]$FilteredReconciliationOldestParallelBlocks = 1,
  [ValidateRange(1, 4)]
  [int]$FilteredReconciliationRequestsPerLane = 2,
  [ValidateRange(1, 4)]
  [int]$FilteredReconciliationBurstRequestsPerLane = 4,
  [ValidateRange(100, 100000)]
  [int]$FilteredReconciliationBurstPendingThreshold = 2000,
  [ValidateRange(0, 99999)]
  [int]$FilteredReconciliationBurstResumeThreshold = 1000,
  [ValidateRange(1, 100)]
  [int]$FilteredReconciliationMaximumPasses = 20,
  [ValidateRange(1, 10000)]
  [int]$FilteredReconciliationFallbackBatchSize = 100,
  [ValidateRange(1, 100)]
  [int]$FilteredReconciliationFallbackMaximumPasses = 10,
  [ValidateRange(1, 4)]
  [int]$FilteredReconciliationFallbackRequestsPerLane = 1,
  [ValidateRange(1, 100)]
  [int]$ReconciliationSafeSampleLimit = 10,
  [ValidateRange(1, 100)]
  [int]$NormalizationClaimBatchSize = 20,
  [ValidateRange(1, 32)]
  [int]$NormalizationParallelJobs = 4,
  [ValidateRange(1, 16)]
  [int]$OwnerExtractionParallelJobs = 12,
  [ValidateRange(1, 16)]
  [int]$OwnerExtractionFallbackParallelJobs = 10,
  [ValidateRange(1, 100)]
  [int]$OwnerExtractionSafeSampleLimit = 10,
  [ValidateRange(30, 600)]
  [int]$OwnerExtractionFreshnessFallbackSeconds = 180,
  [ValidateRange(100, 100000)]
  [int]$ReconciliationPausePendingThreshold = 5000,
  [ValidateRange(0, 99999)]
  [int]$ReconciliationResumePendingThreshold = 4000,
  [ValidateRange(100, 100000)]
  [int]$FilteredBacklogWarningThreshold = 6000,
  [ValidateRange(100, 100000)]
  [int]$FilteredBacklogCriticalThreshold = 10000,
  [ValidateRange(100, 200000)]
  [int]$FilteredBacklogEmergencyPauseThreshold = 20000,
  [ValidateRange(0, 99999)]
  [int]$FilteredBacklogResumeThreshold = 4000,
  [ValidateRange(1, 240)]
  [int]$FilteredBacklogProjectedPauseMinutes = 20,
  [ValidateRange(1, 20)]
  [int]$FilteredBacklogGrowthSampleLimit = 3,
  [ValidateRange(1, 240)]
  [int]$FilteredCollectorRecoveryRampMinutes = 15,
  [ValidateRange(30, 3600)]
  [int]$FilteredCollectorRecoveryMaxDurationSeconds = 300,
  [ValidateRange(100, 100000)]
  [int]$FilteredCollectorRecoveryMaxMessages = 10000,
  [ValidateRange(1000000, 250000000)]
  [int]$FilteredCollectorRecoveryMaxBytes = 20000000,
  [ValidateRange(1, 20)]
  [int]$FilteredReconciliationFallbackParallelBlocks = 4,
  [ValidateRange(1, 20)]
  [int]$FilteredReconciliationFallbackNewestParallelBlocks = 3,
  [ValidateRange(0, 20)]
  [int]$FilteredReconciliationFallbackOldestParallelBlocks = 1,
  [ValidateRange(1, 128)]
  [int]$MinimumFreeRamGiB = 8,
  [ValidateRange(1, 100)]
  [int]$MaximumPagefileUsagePercent = 75,
  [ValidateRange(1, 100)]
  [int]$MaximumSustainedCpuPercent = 95,
  [ValidateRange(1, 100)]
  [int]$MaximumSustainedDiskPercent = 95,
  [ValidateRange(1, 1000)]
  [int]$MaximumSustainedDiskLatencyMs = 25,
  [ValidateRange(1, 1000)]
  [int]$MaximumSustainedDiskQueueLength = 32,
  [ValidateRange(1, 20)]
  [int]$UnsafeResourceSampleLimit = 3,
  [ValidateRange(60, 86400)]
  [int]$RetentionIntervalSeconds = 300,
  [ValidateRange(1, 30)]
  [int]$RawRetentionDays = 3,
  [ValidatePattern('^protocol_[0-9A-Z]{26}$')]
  [string]$ResearchProtocolId = "protocol_2B3KFFH7GQ8VJTA0VX0A7TX42R",
  [switch]$EnableFullChainCapture
)

$ErrorActionPreference = "Stop"
if ($ReconciliationResumePendingThreshold -ge $ReconciliationPausePendingThreshold) {
  throw "Reconciliation resume threshold must be lower than its pause threshold"
}
if ($OwnerExtractionFallbackParallelJobs -gt $OwnerExtractionParallelJobs) {
  throw "Owner-extraction fallback parallelism cannot exceed normal parallelism"
}
if ($FilteredReconciliationBurstRequestsPerLane -lt $FilteredReconciliationRequestsPerLane) {
  throw "Reconciliation burst request window cannot be lower than its normal window"
}
if ($FilteredReconciliationBurstResumeThreshold -ge $FilteredReconciliationBurstPendingThreshold) {
  throw "Reconciliation burst resume threshold must be lower than its activation threshold"
}
if ($FilteredReconciliationNewestParallelBlocks + $FilteredReconciliationOldestParallelBlocks -ne $FilteredReconciliationParallelBlocks) {
  throw "Fresh and backlog reconciliation workers must add up to total parallel blocks"
}
if ($FilteredReconciliationFallbackNewestParallelBlocks + $FilteredReconciliationFallbackOldestParallelBlocks -ne $FilteredReconciliationFallbackParallelBlocks) {
  throw "Fallback fresh and backlog workers must add up to fallback parallel blocks"
}
if (-not ($FilteredBacklogResumeThreshold -lt $FilteredBacklogWarningThreshold -and
  $FilteredBacklogWarningThreshold -lt $FilteredBacklogCriticalThreshold -and
  $FilteredBacklogCriticalThreshold -lt $FilteredBacklogEmergencyPauseThreshold)) {
  throw "Filtered backlog thresholds must increase from resume through emergency pause"
}
function Stop-CfieProcessTree([int]$TargetProcessId) {
  $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $TargetProcessId" -ErrorAction SilentlyContinue)
  foreach ($child in $children) {
    Stop-CfieProcessTree -TargetProcessId ([int]$child.ProcessId)
  }
  Stop-Process -Id $TargetProcessId -Force -ErrorAction SilentlyContinue
}
function Test-CfieProcess([object]$TargetProcess, [string]$CommandPattern) {
  if ($null -eq $TargetProcess) { return $false }
  try {
    $actual = Get-CimInstance Win32_Process -Filter ("ProcessId = {0}" -f $TargetProcess.Id) -ErrorAction Stop
    return $null -ne $actual -and $actual.CommandLine -match $CommandPattern
  } catch {
    return $false
  }
}
function Get-CfieReconciliationBackpressureState(
  [bool]$Active,
  [int]$CombinedPending,
  [int]$PauseThreshold,
  [int]$ResumeThreshold
) {
  if ($Active) {
    return $CombinedPending -gt $ResumeThreshold
  }
  return $CombinedPending -gt $PauseThreshold
}
function Test-CfieProcessDescendsFrom([int]$ProcessId, [int]$AncestorProcessId, [hashtable]$ProcessById) {
  $visited = @{}
  $currentProcessId = $ProcessId
  while ($currentProcessId -gt 0 -and -not $visited.ContainsKey($currentProcessId)) {
    if ($currentProcessId -eq $AncestorProcessId) { return $true }
    $visited[$currentProcessId] = $true
    if (-not $ProcessById.ContainsKey($currentProcessId)) { return $false }
    $currentProcessId = [int]$ProcessById[$currentProcessId].ParentProcessId
  }
  return $false
}
function Stop-StaleCfieServiceRoots([int]$SupervisorProcessId) {
  $serviceCommandPatterns = @(
    'ingestion collect:service.+--enable-read-only-service',
    'ingestion normalize:service.+--enable-read-only-normalization',
    'ingestion observe:filtered-solana.+--enable-read-only-filtered-stream',
    'ingestion reconcile:filtered-solana.+--enable-read-only-reconciliation',
    'ingestion derive:service.+--enable-read-only-derivation',
    'strategy-worker start.+--enable-paper-proposal-service',
    'dashboard start'
  )
  $processes = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue)
  $processById = @{}
  foreach ($process in $processes) {
    $processById[[int]$process.ProcessId] = $process
  }
  $staleRoots = @($processes | Where-Object {
    $commandLine = [string]$_.CommandLine
    $matchesService = $false
    foreach ($pattern in $serviceCommandPatterns) {
      if ($commandLine -match $pattern) {
        $matchesService = $true
        break
      }
    }
    $matchesService -and -not (Test-CfieProcessDescendsFrom `
      -ProcessId ([int]$_.ProcessId) `
      -AncestorProcessId $SupervisorProcessId `
      -ProcessById $processById)
  })
  foreach ($staleRoot in $staleRoots) {
    Stop-CfieProcessTree -TargetProcessId ([int]$staleRoot.ProcessId)
  }
  return @($staleRoots | ForEach-Object { [int]$_.ProcessId })
}
function Write-CfieJsonAtomically([object]$Value, [string]$DestinationPath) {
  $absoluteDestinationPath = [System.IO.Path]::GetFullPath($DestinationPath)
  $destinationDirectory = Split-Path -Parent $absoluteDestinationPath
  $operationId = [System.Guid]::NewGuid().ToString("N")
  $temporaryPath = Join-Path $destinationDirectory (".{0}.{1}.tmp" -f ([System.IO.Path]::GetFileName($absoluteDestinationPath)), $operationId)
  $backupPath = Join-Path $destinationDirectory ".status.json.replace.bak"
  try {
    $Value | ConvertTo-Json | Set-Content -LiteralPath $temporaryPath -Encoding utf8
    # Windows PowerShell's Move-Item -Force does not reliably replace an
    # existing file. File.Replace preserves the atomic status-file update.
    if (Test-Path -LiteralPath $absoluteDestinationPath) {
      try {
        [System.IO.File]::Replace($temporaryPath, $absoluteDestinationPath, $backupPath, $true)
      } catch [System.ArgumentException] {
        # Some Windows scheduled-task profiles reject File.Replace paths even
        # on the same NTFS volume. Copy the completed temporary file as a
        # fail-safe so status reporting cannot terminate the supervisor.
        [System.IO.File]::Copy($temporaryPath, $absoluteDestinationPath, $true)
      }
    } else {
      [System.IO.File]::Move($temporaryPath, $absoluteDestinationPath)
    }
  } finally {
    if (Test-Path -LiteralPath $temporaryPath) {
      Remove-Item -LiteralPath $temporaryPath -Force
    }
    if (Test-Path -LiteralPath $backupPath) {
      Remove-Item -LiteralPath $backupPath -Force
    }
  }
}
function Read-CfieWindowsDpapiSecureString([string]$SecretPath) {
  Add-Type -AssemblyName System.Security
  $serialized = (Get-Content -LiteralPath $SecretPath -Raw).Trim()
  if ($serialized.Length -eq 0 -or ($serialized.Length % 2) -ne 0 -or $serialized -notmatch '^[0-9a-fA-F]+$') {
    throw "Protected CFIE credential has an invalid format"
  }
  $protectedBytes = [byte[]]::new($serialized.Length / 2)
  for ($index = 0; $index -lt $protectedBytes.Length; $index++) {
    $protectedBytes[$index] = [Convert]::ToByte($serialized.Substring($index * 2, 2), 16)
  }
  $plainBytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
    $protectedBytes,
    $null,
    [System.Security.Cryptography.DataProtectionScope]::CurrentUser
  )
  try {
    return [System.Text.Encoding]::Unicode.GetString($plainBytes)
  } finally {
    [Array]::Clear($plainBytes, 0, $plainBytes.Length)
    [Array]::Clear($protectedBytes, 0, $protectedBytes.Length)
  }
}
if ($RestartDelaySeconds -lt 5 -or $RestartDelaySeconds -gt 3600) {
  throw "Restart delay must be between 5 and 3600 seconds"
}
if ($StorageCriticalFreeGiB -lt 1 -or $StorageWarningFreeGiB -le $StorageCriticalFreeGiB) {
  throw "Storage thresholds must be positive and warning must exceed critical"
}

$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$runtimeRoot = Join-Path $workspace ".atl-data\cfie-supervisor"
[System.IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$supervisorMutex = [System.Threading.Mutex]::new($false, "Local\CFIEReadOnlySupervisor")
$supervisorMutexAcquired = $false
try {
  $supervisorMutexAcquired = $supervisorMutex.WaitOne(0)
} catch [System.Threading.AbandonedMutexException] {
  # A force-stopped prior supervisor releases ownership through Windows. The
  # replacement instance now owns the mutex and can safely reclaim its roots.
  $supervisorMutexAcquired = $true
}
if (-not $supervisorMutexAcquired) {
  throw "Another CFIE read-only supervisor is already running"
}
$reclaimedStaleProcessIds = @(Stop-StaleCfieServiceRoots -SupervisorProcessId $PID)
trap {
  $_ | Out-String | Set-Content -LiteralPath (Join-Path $runtimeRoot "supervisor-error.log") -Encoding utf8
  exit 1
}

$workspaceProfile = Split-Path (Split-Path (Split-Path $workspace -Parent) -Parent) -Parent
$env:CFIE_PROFILE_ROOT = $workspaceProfile
$defaultSecretPath = Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"
$profileSecretPath = Join-Path $workspaceProfile "AppData\Local\CFIE\cfie-postgres-password.dpapi"
$workspaceSecretPath = Join-Path $workspace ".atl-data\secrets\cfie-postgres-password.dpapi"
$secretPath = if (Test-Path -LiteralPath $defaultSecretPath) {
  $defaultSecretPath
} elseif (Test-Path -LiteralPath $profileSecretPath) {
  $profileSecretPath
} else {
  $workspaceSecretPath
}
if (-not (Test-Path -LiteralPath $secretPath)) {
  throw "Protected CFIE PostgreSQL credential is missing"
}
$password = Read-CfieWindowsDpapiSecureString -SecretPath $secretPath
$encodedPassword = [System.Uri]::EscapeDataString($password)
$databaseHost = if ([string]::IsNullOrWhiteSpace($env:CFIE_DATABASE_HOST)) { "127.0.0.1" } else { $env:CFIE_DATABASE_HOST }
if ($databaseHost -notmatch '^[A-Za-z0-9.-]+$') { throw "CFIE database host is invalid" }
$env:CFIE_DATABASE_URL = "postgresql://cfie_app:$encodedPassword@${databaseHost}:5432/cfie_research"
$password = $null
$encodedPassword = $null
$profileHeliusSecretPath = Join-Path $workspaceProfile "AppData\Local\CFIE\helius-api-key.dpapi"
$workspaceHeliusSecretPath = Join-Path $workspace ".atl-data\secrets\helius-api-key.dpapi"
$heliusSecretPath = if (Test-Path -LiteralPath $profileHeliusSecretPath) {
  $profileHeliusSecretPath
} else {
  $workspaceHeliusSecretPath
}
if (-not (Test-Path -LiteralPath $heliusSecretPath)) {
  throw "Protected CFIE Helius credential is missing"
}
$solanaRpcProvider = "HELIUS"
$solanaRpcCredentialConfigured = $true
Add-Type -AssemblyName System.Security
$protectedHeliusKey = [Convert]::FromBase64String(
  (Get-Content -LiteralPath $heliusSecretPath -Raw).Trim()
)
$heliusEntropy = [System.Text.Encoding]::UTF8.GetBytes("CFIE:HELIUS:API_KEY:V1")
$heliusKeyBytes = [System.Security.Cryptography.ProtectedData]::Unprotect(
  $protectedHeliusKey,
  $heliusEntropy,
  [System.Security.Cryptography.DataProtectionScope]::CurrentUser
)
try {
  $heliusKey = [System.Text.Encoding]::UTF8.GetString($heliusKeyBytes)
  $env:CFIE_SOLANA_RPC_URL = "https://mainnet.helius-rpc.com/?api-key=$heliusKey"
  $env:CFIE_SOLANA_WEBSOCKET_URL = "wss://atlas-mainnet.helius-rpc.com/?api-key=$heliusKey"
} finally {
  $heliusKey = $null
  [Array]::Clear($heliusKeyBytes, 0, $heliusKeyBytes.Length)
  [Array]::Clear($protectedHeliusKey, 0, $protectedHeliusKey.Length)
}
$env:ATL_DASHBOARD_HOST = "0.0.0.0"
$env:ATL_DASHBOARD_PORT = "4173"

$pnpmCommand = Get-Command pnpm.cmd -ErrorAction SilentlyContinue
$pnpm = if ($null -ne $pnpmCommand) {
  $pnpmCommand.Source
} else {
  Join-Path $env:APPDATA "npm\pnpm.cmd"
}
if (-not (Test-Path -LiteralPath $pnpm)) { throw "pnpm.cmd was not found for the CFIE supervisor" }
Push-Location $workspace
try {
  & $pnpm build
  if ($LASTEXITCODE -ne 0) { throw "CFIE build failed before supervisor startup" }
  $leaseRecoveryPerformed = $false
  if ($reclaimedStaleProcessIds.Count -gt 0) {
    & $pnpm --filter @autonomous-trading-lab/ingestion operations:recover-leases -- --recover-supervisor-handoff
    if ($LASTEXITCODE -ne 0) { throw "CFIE service lease recovery failed after stale-process reclamation" }
    $leaseRecoveryPerformed = $true
  }

  $collector = $null
  $normalizers = @{}
  $filteredCollector = $null
  $filteredReconciler = $null
  $deriver = $null
  $deriverRestartCount = 0
  $lastDeriverStart = $null
  $lastDeriverExitAt = $null
  $lastDeriverExitCode = $null
  $deriverStdoutPath = $null
  $deriverStderrPath = $null
  $strategyBot = $null
  $dashboard = $null
  $research = $null
  $enrichment = $null
  $fundamentals = $null
  $retention = $null
  $lastResearchStart = $null
  $lastEnrichmentStart = $null
  $lastFundamentalsStart = $null
  $lastRetentionStart = $null
  $lastFilteredReconciliationStart = $null
  $lastFilteredCollectorStart = $null
  $lastSuccessfulHealthAt = $null
  $lastKnownDatabaseSizeGiB = $null
  $reconciliationBackpressureActive = $false
  $filteredCollectionBackpressureActive = $false
  $filteredCollectionPaused = $false
  $filteredCollectionPauseReason = $null
  $filteredCollectionEmergencyPaused = $false
  $filteredCollectorRecoveryUntil = $null
  $filteredCollectorRecoveryActive = $false
  $filteredBacklogLevel = "NORMAL"
  $previousFilteredBacklog = $null
  $previousFilteredBacklogAt = $null
  $filteredBacklogSlopePerMinute = $null
  $filteredBacklogPositiveGrowthSamples = 0
  $filteredBacklogProjectedMinutesToCritical = $null
  $effectiveFilteredReconciliationParallelBlocks = $FilteredReconciliationParallelBlocks
  $effectiveFilteredReconciliationNewestParallelBlocks = $FilteredReconciliationNewestParallelBlocks
  $effectiveFilteredReconciliationOldestParallelBlocks = $FilteredReconciliationOldestParallelBlocks
  $reconciliationSafetyFallbackActive = $false
  $reconciliationSafetyFallbackReason = $null
  $reconciliationSafeSamples = 0
  $reconciliationBurstActive = $false
  $unsafeResourceSamples = 0
  $ownerExtractionSafetyFallbackActive = $false
  $ownerExtractionSafetyFallbackReason = $null
  $ownerExtractionSafeSamples = 0
  $effectiveOwnerExtractionParallelJobs = $OwnerExtractionParallelJobs
  $ownerExtractionControlPath = Join-Path $runtimeRoot "owner-extraction-control.json"
  $lastReconcilerResultWriteTime = $null
  $lastReconcilerFailed = 0
  $normalizationPending = $null
  $pendingOwnerExtractions = $null
  $ownerExtractionAgeSeconds = $null
  $ownerExtractionInspectionCapped = $null
  $pendingFilteredReconciliations = $null
  $combinedReconciliationPending = $null
  $filteredStreamMarker = Join-Path $workspace ".atl-data\secrets\helius-enhanced-websocket.enabled"
  $filteredStreamEnabled = Test-Path -LiteralPath $filteredStreamMarker
  $previousStatusPath = Join-Path $runtimeRoot "status.json"
  if (Test-Path -LiteralPath $previousStatusPath) {
    try {
      $previousStatus = Get-Content -LiteralPath $previousStatusPath -Raw | ConvertFrom-Json
      if ($null -ne $previousStatus.lastEnrichmentStart) {
        $lastEnrichmentStart = [DateTime]::Parse($previousStatus.lastEnrichmentStart)
      }
      if ($null -ne $previousStatus.lastFundamentalsStart) {
        $lastFundamentalsStart = [DateTime]::Parse($previousStatus.lastFundamentalsStart)
      }
      if ($null -ne $previousStatus.lastRetentionStart) {
        $lastRetentionStart = [DateTime]::Parse($previousStatus.lastRetentionStart)
      }
      if ($null -ne $previousStatus.deriverRestartCount) {
        $deriverRestartCount = [int]$previousStatus.deriverRestartCount
      }
      if ($null -ne $previousStatus.lastDeriverStart) {
        $lastDeriverStart = [DateTime]::Parse($previousStatus.lastDeriverStart)
      }
      if ($null -ne $previousStatus.lastDeriverExitAt) {
        $lastDeriverExitAt = [DateTime]::Parse($previousStatus.lastDeriverExitAt)
      }
      if ($null -ne $previousStatus.lastDeriverExitCode) {
        $lastDeriverExitCode = [int]$previousStatus.lastDeriverExitCode
      }
      if ($null -ne $previousStatus.normalizationPending) {
        $normalizationPending = [int]$previousStatus.normalizationPending
      }
      if ($null -ne $previousStatus.pendingFilteredReconciliations) {
        $pendingFilteredReconciliations = [int]$previousStatus.pendingFilteredReconciliations
        $filteredCollectionBackpressureActive = if ($null -ne $previousStatus.filteredCollectionBackpressureActive) {
          [bool]$previousStatus.filteredCollectionBackpressureActive -or $pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold
        } else {
          $pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold
        }
        $filteredCollectionPaused = if ($null -ne $previousStatus.filteredCollectionPaused) {
          [bool]$previousStatus.filteredCollectionPaused -or $pendingFilteredReconciliations -ge $FilteredBacklogCriticalThreshold
        } else {
          $pendingFilteredReconciliations -ge $FilteredBacklogCriticalThreshold
        }
        if ($filteredCollectionPaused) {
          $filteredCollectionPauseReason = if ($pendingFilteredReconciliations -ge $FilteredBacklogCriticalThreshold) {
            "CRITICAL_BACKLOG"
          } else {
            "PRESERVED_FROM_PREVIOUS_STATUS"
          }
        }
        $filteredCollectionEmergencyPaused = $pendingFilteredReconciliations -ge $FilteredBacklogEmergencyPauseThreshold
        $previousFilteredBacklog = $pendingFilteredReconciliations
        $previousFilteredBacklogAt = Get-Date
      }
      if ($null -ne $normalizationPending -or $null -ne $pendingFilteredReconciliations) {
        $combinedReconciliationPending = [int]$(if ($null -eq $normalizationPending) { 0 } else { $normalizationPending }) +
          [int]$(if ($null -eq $pendingFilteredReconciliations) { 0 } else { $pendingFilteredReconciliations })
        $previousReconciliationBackpressureActive = if ($null -eq $previousStatus.reconciliationBackpressureActive) {
          $false
        } else {
          [bool]$previousStatus.reconciliationBackpressureActive
        }
        $reconciliationBackpressureActive = Get-CfieReconciliationBackpressureState `
          -Active $previousReconciliationBackpressureActive `
          -CombinedPending $combinedReconciliationPending `
          -PauseThreshold $ReconciliationPausePendingThreshold `
          -ResumeThreshold $ReconciliationResumePendingThreshold
      }
      if ($null -ne $previousStatus.filteredCollectorRecoveryUntil) {
        $filteredCollectorRecoveryUntil = [DateTime]::Parse($previousStatus.filteredCollectorRecoveryUntil)
      }
      if ($null -ne $previousStatus.reconciliationSafetyFallbackActive -and [bool]$previousStatus.reconciliationSafetyFallbackActive) {
        $reconciliationSafetyFallbackActive = $true
        $reconciliationSafetyFallbackReason = "preserved from previous supervisor status"
        $effectiveFilteredReconciliationParallelBlocks = $FilteredReconciliationFallbackParallelBlocks
        $effectiveFilteredReconciliationNewestParallelBlocks = $FilteredReconciliationFallbackNewestParallelBlocks
        $effectiveFilteredReconciliationOldestParallelBlocks = $FilteredReconciliationFallbackOldestParallelBlocks
      }
      if ($null -ne $previousStatus.reconciliationBurstActive) {
        $reconciliationBurstActive = [bool]$previousStatus.reconciliationBurstActive
      }
      if ($null -ne $previousStatus.databaseSizeGiB) {
        $lastKnownDatabaseSizeGiB = [double]$previousStatus.databaseSizeGiB
        $previousHealthSuccessAt = if ($null -ne $previousStatus.lastDatabaseHealthSuccessAt) {
          $previousStatus.lastDatabaseHealthSuccessAt
        } else {
          $previousStatus.observedAt
        }
        if ($null -ne $previousHealthSuccessAt) {
          $lastSuccessfulHealthAt = [DateTime]::Parse($previousHealthSuccessAt)
        }
      }
    } catch {
      $lastEnrichmentStart = Get-Date
    }
  }
  $forecastBaselineFreeGiB = $null
  $forecastBaselineAt = $null
  $lastStorageDrainGiBPerDay = $null
  $lastEstimatedDaysToCritical = $null
  while ($true) {
    $observedAt = Get-Date
    $healthSnapshot = $null
    try {
      try {
        $healthSnapshot = Invoke-RestMethod -Uri "http://127.0.0.1:$($env:ATL_DASHBOARD_PORT)/api/health" -TimeoutSec $DashboardHealthTimeoutSeconds
      } catch {
        # HTTP 503 is the dashboard's valid response for unhealthy operational data. Its JSON
        # still proves database connectivity and contains the authoritative size and queue state.
        $response = $_.Exception.Response
        if ($null -eq $response -or [int]$response.StatusCode -ne 503) { throw }
        $responseBody = [string]$_.ErrorDetails.Message
        if ([string]::IsNullOrWhiteSpace($responseBody)) {
          $reader = $null
          try {
            $reader = [System.IO.StreamReader]::new($response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
          } finally {
            if ($null -ne $reader) { $reader.Dispose() }
          }
        }
        if ([string]::IsNullOrWhiteSpace($responseBody)) { throw }
        $healthSnapshot = $responseBody | ConvertFrom-Json
      }
      if ($null -eq $healthSnapshot.databaseSizeBytes) {
        throw "Dashboard health response omitted database size"
      }
      $lastKnownDatabaseSizeGiB = [math]::Round(([double]$healthSnapshot.databaseSizeBytes / 1GB), 2)
      $lastSuccessfulHealthAt = $observedAt
      $normalizationPending = [int]$healthSnapshot.queue.pending
      $pendingOwnerExtractions = [int]$healthSnapshot.pendingOwnerExtractions
      $ownerExtractionAgeSeconds = if ($null -eq $healthSnapshot.ownerExtractionAgeSeconds) {
        $null
      } else {
        [double]$healthSnapshot.ownerExtractionAgeSeconds
      }
      $ownerExtractionInspectionCapped = [bool]$healthSnapshot.ownerExtractionInspectionCapped
      $pendingFilteredReconciliations = [int]$healthSnapshot.pendingFilteredReconciliations
      $combinedReconciliationPending = $normalizationPending + $pendingFilteredReconciliations
      $reconciliationBackpressureActive = Get-CfieReconciliationBackpressureState `
        -Active $reconciliationBackpressureActive `
        -CombinedPending $combinedReconciliationPending `
        -PauseThreshold $ReconciliationPausePendingThreshold `
        -ResumeThreshold $ReconciliationResumePendingThreshold
      if ($null -ne $previousFilteredBacklog -and $null -ne $previousFilteredBacklogAt) {
        $backlogElapsedMinutes = ($observedAt - $previousFilteredBacklogAt).TotalMinutes
        if ($backlogElapsedMinutes -gt 0) {
          $filteredBacklogSlopePerMinute = [math]::Round(
            ($pendingFilteredReconciliations - $previousFilteredBacklog) / $backlogElapsedMinutes,
            2
          )
          if ($filteredBacklogSlopePerMinute -gt 0) {
            $filteredBacklogPositiveGrowthSamples += 1
          } else {
            $filteredBacklogPositiveGrowthSamples = 0
          }
        }
      }
      $previousFilteredBacklog = $pendingFilteredReconciliations
      $previousFilteredBacklogAt = $observedAt
      if (-not $filteredCollectionBackpressureActive -and $pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold) {
        $filteredCollectionBackpressureActive = $true
      } elseif ($filteredCollectionBackpressureActive -and $pendingFilteredReconciliations -le $FilteredBacklogResumeThreshold) {
        $filteredCollectionBackpressureActive = $false
      }
      $filteredBacklogProjectedMinutesToCritical = if (
        $pendingFilteredReconciliations -ge $FilteredBacklogWarningThreshold -and
        $pendingFilteredReconciliations -lt $FilteredBacklogCriticalThreshold -and
        $null -ne $filteredBacklogSlopePerMinute -and
        $filteredBacklogSlopePerMinute -gt 0
      ) {
        [math]::Round(
          ($FilteredBacklogCriticalThreshold - $pendingFilteredReconciliations) / $filteredBacklogSlopePerMinute,
          2
        )
      } else {
        $null
      }
      if (-not $filteredCollectionPaused -and $pendingFilteredReconciliations -ge $FilteredBacklogCriticalThreshold) {
        $filteredCollectionPaused = $true
        $filteredCollectionPauseReason = "CRITICAL_BACKLOG"
        $filteredCollectorRecoveryUntil = $null
      } elseif ($filteredCollectionPaused -and $pendingFilteredReconciliations -le $FilteredBacklogResumeThreshold) {
        $filteredCollectionPaused = $false
        $filteredCollectionPauseReason = $null
        $filteredCollectorRecoveryUntil = $observedAt.AddMinutes($FilteredCollectorRecoveryRampMinutes)
        $filteredBacklogPositiveGrowthSamples = 0
      }
      if (-not $filteredCollectionEmergencyPaused -and $pendingFilteredReconciliations -ge $FilteredBacklogEmergencyPauseThreshold) {
        $filteredCollectionEmergencyPaused = $true
      } elseif ($filteredCollectionEmergencyPaused -and $pendingFilteredReconciliations -le $FilteredBacklogResumeThreshold) {
        $filteredCollectionEmergencyPaused = $false
      }
      $filteredCollectorRecoveryActive = -not $filteredCollectionPaused -and
        $null -ne $filteredCollectorRecoveryUntil -and
        $observedAt -lt $filteredCollectorRecoveryUntil
      $filteredBacklogLevel = if ($pendingFilteredReconciliations -gt $FilteredBacklogEmergencyPauseThreshold) {
        "EMERGENCY"
      } elseif ($pendingFilteredReconciliations -gt $FilteredBacklogCriticalThreshold) {
        "CRITICAL"
      } elseif ($pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold) {
        "WARNING"
      } else {
        "NORMAL"
      }
    } catch {
      $healthSnapshot = $null
      $normalizationPending = $null
      $pendingFilteredReconciliations = $null
      $combinedReconciliationPending = $null
    }
    $operatingSystem = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
    $freeRamGiB = if ($null -eq $operatingSystem) { $null } else {
      [math]::Round(([double]$operatingSystem.FreePhysicalMemory / 1MB), 2)
    }
    $processorSamples = @(Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue)
    $cpuLoadPercent = if ($processorSamples.Count -eq 0) { $null } else {
      [math]::Round((($processorSamples | Measure-Object LoadPercentage -Average).Average), 1)
    }
    $pagefileSamples = @(Get-CimInstance Win32_PageFileUsage -ErrorAction SilentlyContinue)
    $pagefileAllocatedGiB = [math]::Round((($pagefileSamples | Measure-Object AllocatedBaseSize -Sum).Sum / 1024), 2)
    $pagefileCurrentGiB = [math]::Round((($pagefileSamples | Measure-Object CurrentUsage -Sum).Sum / 1024), 2)
    $pagefilePeakGiB = [math]::Round((($pagefileSamples | Measure-Object PeakUsage -Sum).Sum / 1024), 2)
    $pagefileUsagePercent = if ($pagefileAllocatedGiB -le 0) { 0 } else {
      [math]::Round(($pagefileCurrentGiB / $pagefileAllocatedGiB) * 100, 1)
    }
    $diskSample = Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -eq "_Total" } | Select-Object -First 1
    $diskLoadPercent = if ($null -eq $diskSample) { $null } else {
      [math]::Round([math]::Min(100, [double]$diskSample.PercentDiskTime), 1)
    }
    $databaseDiskCounterSamples = @()
    try {
      $databaseDiskCounterSamples = @((Get-Counter -Counter @(
        '\PhysicalDisk(*)\Avg. Disk sec/Transfer',
        '\PhysicalDisk(*)\Current Disk Queue Length'
      ) -SampleInterval 1 -MaxSamples 1 -ErrorAction Stop).CounterSamples | Where-Object {
        $_.InstanceName -match '\sD:$'
      })
    } catch {
      $databaseDiskCounterSamples = @()
    }
    $databaseDiskLatencySample = $databaseDiskCounterSamples |
      Where-Object { $_.Path -match 'avg\. disk sec/transfer$' } | Select-Object -First 1
    $databaseDiskQueueSample = $databaseDiskCounterSamples |
      Where-Object { $_.Path -match 'current disk queue length$' } | Select-Object -First 1
    $databaseDiskLatencyMs = if ($null -eq $databaseDiskLatencySample) { $null } else {
      [math]::Round(([double]$databaseDiskLatencySample.CookedValue * 1000), 3)
    }
    $databaseDiskQueueLength = if ($null -eq $databaseDiskQueueSample) { $null } else {
      [math]::Round([double]$databaseDiskQueueSample.CookedValue, 2)
    }
    $resourcePressureReasons = @()
    if ($null -ne $freeRamGiB -and $freeRamGiB -lt $MinimumFreeRamGiB) {
      $resourcePressureReasons += "free RAM below ${MinimumFreeRamGiB} GiB"
    }
    if ($pagefileUsagePercent -ge $MaximumPagefileUsagePercent) {
      $resourcePressureReasons += "pagefile usage at or above ${MaximumPagefileUsagePercent}%"
    }
    if ($null -ne $cpuLoadPercent -and $cpuLoadPercent -ge $MaximumSustainedCpuPercent) {
      $resourcePressureReasons += "CPU at or above ${MaximumSustainedCpuPercent}%"
    }
    if ($null -ne $databaseDiskLatencyMs -and $databaseDiskLatencyMs -ge $MaximumSustainedDiskLatencyMs) {
      $resourcePressureReasons += "D: latency at or above ${MaximumSustainedDiskLatencyMs} ms"
    }
    if ($null -ne $databaseDiskQueueLength -and
      $databaseDiskQueueLength -ge $MaximumSustainedDiskQueueLength -and
      $null -ne $databaseDiskLatencyMs -and
      $databaseDiskLatencyMs -ge ([math]::Min(10, $MaximumSustainedDiskLatencyMs))) {
      $resourcePressureReasons += "D: queue at or above ${MaximumSustainedDiskQueueLength} with elevated latency"
    }
    if ($resourcePressureReasons.Count -gt 0) { $unsafeResourceSamples += 1 } else { $unsafeResourceSamples = 0 }
    $ownerExtractionPressureReasons = @($resourcePressureReasons)
    $ownerExtractionImmediateFallback = $false
    if ($null -ne $healthSnapshot -and
      [double]$healthSnapshot.chainAgeSeconds -ge $OwnerExtractionFreshnessFallbackSeconds) {
      $ownerExtractionPressureReasons += "chain freshness age at or above ${OwnerExtractionFreshnessFallbackSeconds} seconds"
      $ownerExtractionImmediateFallback = $true
    }
    if ($null -ne $pendingFilteredReconciliations -and
      $pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold) {
      $ownerExtractionPressureReasons += "filtered backlog above warning threshold"
      $ownerExtractionImmediateFallback = $true
    }
    if ($filteredCollectionPaused) {
      $ownerExtractionPressureReasons += "filtered collection paused"
      $ownerExtractionImmediateFallback = $true
    }
    if ($ownerExtractionPressureReasons.Count -gt 0) {
      $ownerExtractionSafeSamples = 0
    } else {
      $ownerExtractionSafeSamples += 1
    }
    if (-not $ownerExtractionSafetyFallbackActive -and (
      $unsafeResourceSamples -ge $UnsafeResourceSampleLimit -or $ownerExtractionImmediateFallback
    )) {
      $ownerExtractionSafetyFallbackActive = $true
      $ownerExtractionSafetyFallbackReason = $ownerExtractionPressureReasons -join "; "
    } elseif ($ownerExtractionSafetyFallbackActive -and
      $ownerExtractionSafeSamples -ge $OwnerExtractionSafeSampleLimit) {
      $ownerExtractionSafetyFallbackActive = $false
      $ownerExtractionSafetyFallbackReason = $null
    }
    $effectiveOwnerExtractionParallelJobs = if ($ownerExtractionSafetyFallbackActive) {
      $OwnerExtractionFallbackParallelJobs
    } else {
      $OwnerExtractionParallelJobs
    }
    Write-CfieJsonAtomically -Value ([ordered]@{
      observedAt = $observedAt.ToUniversalTime().ToString("o")
      authority = "READ_ONLY_DERIVATION_CONTROL"
      parallelJobs = $effectiveOwnerExtractionParallelJobs
      fallbackActive = $ownerExtractionSafetyFallbackActive
      fallbackReason = $ownerExtractionSafetyFallbackReason
    }) -DestinationPath $ownerExtractionControlPath
    $reconcilerResultPath = Join-Path $runtimeRoot "filtered-reconciler.stdout.log"
    if ((Test-Path -LiteralPath $reconcilerResultPath) -and
      -not (Test-CfieProcess $filteredReconciler "ingestion reconcile:filtered-solana")) {
      $reconcilerResultFile = Get-Item -LiteralPath $reconcilerResultPath
      if ($null -eq $lastReconcilerResultWriteTime -or $reconcilerResultFile.LastWriteTimeUtc -gt $lastReconcilerResultWriteTime) {
        $lastReconcilerResultWriteTime = $reconcilerResultFile.LastWriteTimeUtc
        $reconcilerResultLine = Get-Content -LiteralPath $reconcilerResultPath -Tail 1 -ErrorAction SilentlyContinue
        if (-not [string]::IsNullOrWhiteSpace($reconcilerResultLine)) {
          try {
            $reconcilerResult = $reconcilerResultLine | ConvertFrom-Json
            $lastReconcilerFailed = [int]$reconcilerResult.failed
          } catch {
            $lastReconcilerFailed = 0
          }
        }
      }
    }
    $reconciliationPressureActive = $unsafeResourceSamples -ge $UnsafeResourceSampleLimit -or $lastReconcilerFailed -gt 0
    if ($reconciliationPressureActive) {
      $reconciliationSafeSamples = 0
      if (-not $reconciliationSafetyFallbackActive) {
        $reconciliationSafetyFallbackActive = $true
        $reconciliationSafetyFallbackReason = if ($lastReconcilerFailed -gt 0) {
          "reconciliation RPC or persistence failures detected"
        } else {
          $resourcePressureReasons -join "; "
        }
        $effectiveFilteredReconciliationParallelBlocks = $FilteredReconciliationFallbackParallelBlocks
        $effectiveFilteredReconciliationNewestParallelBlocks = $FilteredReconciliationFallbackNewestParallelBlocks
        $effectiveFilteredReconciliationOldestParallelBlocks = $FilteredReconciliationFallbackOldestParallelBlocks
        if (Test-CfieProcess $filteredReconciler "ingestion reconcile:filtered-solana") {
          Stop-CfieProcessTree -TargetProcessId $filteredReconciler.Id
        }
      }
    } elseif ($reconciliationSafetyFallbackActive) {
      $reconciliationSafeSamples += 1
      if ($reconciliationSafeSamples -ge $ReconciliationSafeSampleLimit) {
        $reconciliationSafetyFallbackActive = $false
        $reconciliationSafetyFallbackReason = $null
        $effectiveFilteredReconciliationParallelBlocks = $FilteredReconciliationParallelBlocks
        $effectiveFilteredReconciliationNewestParallelBlocks = $FilteredReconciliationNewestParallelBlocks
        $effectiveFilteredReconciliationOldestParallelBlocks = $FilteredReconciliationOldestParallelBlocks
      }
    } else {
      $reconciliationSafeSamples = $ReconciliationSafeSampleLimit
    }
    $storagePaths = [ordered]@{
      workspace = $workspace
      backups = "Z:\CFIE\backups"
    }
    $storageVolumes = @($storagePaths.GetEnumerator() | ForEach-Object {
      $volumeName = [System.IO.Path]::GetPathRoot([string]$_.Value).Substring(0, 1)
      $volume = Get-PSDrive -Name $volumeName -ErrorAction SilentlyContinue
      [pscustomobject][ordered]@{
        purpose = $_.Key
        root = if ($null -eq $volume) { [System.IO.Path]::GetPathRoot([string]$_.Value) } else { $volume.Root }
        available = $null -ne $volume
        freeGiB = if ($null -eq $volume) { $null } else { [math]::Round($volume.Free / 1GB, 2) }
      }
    })
    $databaseHealthFailureSeconds = if ($null -eq $lastSuccessfulHealthAt) {
      $null
    } else {
      [math]::Max(0, [math]::Round(($observedAt - $lastSuccessfulHealthAt).TotalSeconds, 1))
    }
    $databaseHealthWithinGrace = $null -ne $lastSuccessfulHealthAt -and
      $databaseHealthFailureSeconds -le $DatabaseHealthGraceSeconds
    $databaseSizeSource = if ($null -ne $healthSnapshot) {
      "LIVE"
    } elseif ($databaseHealthWithinGrace -and $null -ne $lastKnownDatabaseSizeGiB) {
      "LAST_KNOWN_GOOD"
    } else {
      "UNAVAILABLE"
    }
    $databaseSizeGiB = if ($databaseSizeSource -eq "UNAVAILABLE") {
      $null
    } else {
      $lastKnownDatabaseSizeGiB
    }
    $databaseFreeGiB = if ($null -eq $databaseSizeGiB) { 0 } else { [math]::Max(0, $DatabaseMaximumGiB - $databaseSizeGiB) }
    $storageVolumes = @($storageVolumes + [pscustomobject][ordered]@{
      purpose = "database"
      root = "postgresql://${databaseHost}:5432/cfie_research"
      available = $null -ne $databaseSizeGiB
      freeGiB = [math]::Round($databaseFreeGiB, 2)
    })
    $freeGiB = $databaseFreeGiB
    $storageDrainGiBPerDay = $lastStorageDrainGiBPerDay
    $estimatedDaysToCritical = $lastEstimatedDaysToCritical
    if ($null -ne $databaseSizeGiB -and ($null -eq $forecastBaselineFreeGiB -or $null -eq $forecastBaselineAt)) {
      $forecastBaselineFreeGiB = $freeGiB
      $forecastBaselineAt = $observedAt
    } elseif ($null -ne $databaseSizeGiB) {
      $elapsedDays = ($observedAt - $forecastBaselineAt).TotalDays
      if ($elapsedDays -ge ($StorageForecastWindowMinutes / 1440)) {
        $storageDrainGiBPerDay = [math]::Round([math]::Max(0, ($forecastBaselineFreeGiB - $freeGiB) / $elapsedDays), 2)
        if ($storageDrainGiBPerDay -gt 0) {
          $estimatedDaysToCritical = [math]::Round([math]::Max(0, ($freeGiB - $StorageCriticalFreeGiB) / $storageDrainGiBPerDay), 2)
        } else {
          $estimatedDaysToCritical = $null
        }
        $lastStorageDrainGiBPerDay = $storageDrainGiBPerDay
        $lastEstimatedDaysToCritical = $estimatedDaysToCritical
        $forecastBaselineFreeGiB = $freeGiB
        $forecastBaselineAt = $observedAt
      }
    }
    $storageStatus = if ($freeGiB -le $StorageCriticalFreeGiB) {
      "CRITICAL"
    } elseif ($freeGiB -le $StorageWarningFreeGiB) {
      "WARNING"
    } else {
      "HEALTHY"
    }
    $ingestionStoragePaused = $null -eq $databaseSizeGiB -or $databaseFreeGiB -le $DatabasePauseFreeGiB
    if ($ingestionStoragePaused -and (Test-CfieProcess $collector "ingestion collect:service")) {
      Stop-CfieProcessTree -TargetProcessId $collector.Id
    }
    if ($ingestionStoragePaused) {
      foreach ($workerIndex in 1..$NormalizationParallelJobs) {
        $normalizer = $normalizers[$workerIndex]
        if (Test-CfieProcess $normalizer "ingestion normalize:service") {
          Stop-CfieProcessTree -TargetProcessId $normalizer.Id
        }
      }
    }
    if ($ingestionStoragePaused -and (Test-CfieProcess $filteredCollector "ingestion observe:filtered-solana")) {
      Stop-CfieProcessTree -TargetProcessId $filteredCollector.Id
    }
    if ($ingestionStoragePaused -and (Test-CfieProcess $deriver "ingestion derive:service")) {
      Stop-CfieProcessTree -TargetProcessId $deriver.Id
    }
    if (-not $ingestionStoragePaused -and -not (Test-CfieProcess $collector "ingestion collect:service")) {
      $collector = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "collector.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "collector.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "collect:service", "--",
          "--enable-read-only-service", "--output-directory", ".atl-data/cfie-service-postgres",
          "--external-derivation", "--external-normalization",
          $(if ($EnableFullChainCapture) { "--full-chain-capture-enabled" } else { "--disable-full-chain-capture" }),
          "--coinbase-websocket", "wss://ws-feed.exchange.coinbase.com",
          "--coinbase-rest", "https://api.exchange.coinbase.com",
          "--coinbase-product", "SOL-USD", "--coinbase-basis-product", "USDT-USD",
          "--coinbase-benchmark-product", "BTC-USD",
          "--binance-websocket", "wss://stream.binance.us:9443",
          "--binance-rest", "https://api.binance.us", "--binance-symbol", "SOLUSDT",
          "--binance-venue", "binance-us-spot", "--max-runtime-seconds", "604800",
          # Match the seven-day bounded runtime so normal supervision does not manufacture an
          # hourly market-feed disconnect and subsequent sequence-gap backfill.
          "--segment-seconds", "604800", "--retention-days", ([string]$RawRetentionDays),
          "--max-cycle-failures", "10", "--failure-backoff-seconds", "30",
          "--solana-poll-interval-ms", "1000", "--solana-rpc-min-request-interval-ms", "300",
          "--reference-interval-ms", "10000", "--max-reaction-events-per-window", "5",
          "--max-general-outcome-events-per-cycle", "0",
          "--max-general-benchmark-events-per-cycle", "0",
          "--reaction-snapshot-age-seconds", "60", "--solana-max-batch-slots", "5",
          "--solana-max-parallel-blocks", "1", "--solana-max-live-tail-lag-slots", "500"
        )
    }
    if (-not $ingestionStoragePaused) {
      $normalizationClaimBatchPerWorker = [math]::Max(
        1,
        [math]::Ceiling($NormalizationClaimBatchSize / $NormalizationParallelJobs)
      )
      foreach ($workerIndex in 1..$NormalizationParallelJobs) {
        $normalizer = $normalizers[$workerIndex]
        $workerPattern = "ingestion normalize:service.+--worker-index\s+$workerIndex(?:\s|$)"
        if (-not (Test-CfieProcess $normalizer $workerPattern)) {
          $normalizerArguments = @(
            "--filter", "@autonomous-trading-lab/ingestion", "normalize:service", "--",
            "--enable-read-only-normalization", "--output-directory", ".atl-data/cfie-service-postgres",
            "--worker-index", ([string]$workerIndex),
            "--claim-batch-size", ([string]$normalizationClaimBatchPerWorker),
            "--max-runtime-seconds", "604800"
          )
          if ($EnableFullChainCapture) {
            $normalizerArguments += "--retain-unfiltered-blocks"
          }
          $normalizers[$workerIndex] = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
            -RedirectStandardOutput (Join-Path $runtimeRoot ("normalizer-{0}.stdout.log" -f $workerIndex)) `
            -RedirectStandardError (Join-Path $runtimeRoot ("normalizer-{0}.stderr.log" -f $workerIndex)) `
            -ArgumentList $normalizerArguments
        }
      }
    }
    $filteredCollectorDue = $filteredStreamEnabled -and -not (
      Test-CfieProcess $filteredCollector "ingestion observe:filtered-solana"
    )
    # Warning and projected pressure keep the account-only freshness feed. A projection is
    # advisory: stopping the only filtered intake on a short-term slope creates a critical chain
    # freshness gap. Only an observed critical backlog stops intake while reconciliation and
    # normalization drain.
    if ($filteredCollectionPaused -and (Test-CfieProcess $filteredCollector "ingestion observe:filtered-solana")) {
      Stop-CfieProcessTree -TargetProcessId $filteredCollector.Id
    }
    $filteredCollectorMaxDurationSeconds = if ($filteredCollectorRecoveryActive) {
      $FilteredCollectorRecoveryMaxDurationSeconds
    } else {
      3600
    }
    $filteredCollectorMaxMessages = if ($filteredCollectorRecoveryActive) {
      $FilteredCollectorRecoveryMaxMessages
    } else {
      100000
    }
    $filteredCollectorMaxBytes = if ($filteredCollectorRecoveryActive) {
      $FilteredCollectorRecoveryMaxBytes
    } else {
      100000000
    }
    if ($filteredCollectorDue -and -not $filteredCollectionPaused -and -not $ingestionStoragePaused -and -not (Test-CfieProcess $filteredCollector "ingestion observe:filtered-solana")) {
      $lastFilteredCollectorStart = $observedAt
      $filteredCollector = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "filtered-collector.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "filtered-collector.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "observe:filtered-solana", "--",
          "--enable-read-only-filtered-stream", "--database", ".atl-data/research-db",
          "--entity-manifest", "config/solana-filtered-stream.production.json",
          "--filter-id", "verified-entities-v1", "--max-duration-seconds", ([string]$filteredCollectorMaxDurationSeconds),
          "--transaction-details", "accounts",
          "--max-messages", ([string]$filteredCollectorMaxMessages),
          "--max-bytes", ([string]$filteredCollectorMaxBytes), "--max-reconnects", "20"
        )
    }
    $filteredReconciliationDue = $filteredStreamEnabled -and (
      $null -eq $lastFilteredReconciliationStart -or
      (($observedAt - $lastFilteredReconciliationStart).TotalSeconds -ge $FilteredReconciliationIntervalSeconds)
    )
    # When the combined filtered-plus-normalization backlog is pressured, preserve only the
    # newest-first lanes. Restore the historical lane only after the combined queue drains through
    # the lower hysteresis threshold so live freshness cannot be starved by backlog work.
    $reconciliationFreshnessOnlyActive = $reconciliationBackpressureActive
    $activeNewestParallelBlocks = $effectiveFilteredReconciliationNewestParallelBlocks
    $activeOldestParallelBlocks = if ($reconciliationFreshnessOnlyActive) { 0 } else { $effectiveFilteredReconciliationOldestParallelBlocks }
    $activeParallelBlocks = $activeNewestParallelBlocks + $activeOldestParallelBlocks
    # Freshness-only mode changes lane selection, not drain capacity. Reducing the batch or pass
    # count here lets incoming account-only observations outrun reconciliation and defeats the
    # pressure control precisely when it is needed most.
    $activeReconciliationBatchSize = if ($reconciliationSafetyFallbackActive) {
      $FilteredReconciliationFallbackBatchSize
    } else {
      $FilteredReconciliationBatchSize
    }
    $activeReconciliationMaximumPasses = if ($reconciliationSafetyFallbackActive) {
      $FilteredReconciliationFallbackMaximumPasses
    } else {
      $FilteredReconciliationMaximumPasses
    }
    # Preserve the protected 3-newest/1-oldest logical lane split while permitting a small,
    # bounded request window inside each lane. RPC or resource failures switch this back to one
    # request per lane through the existing reconciliation safety fallback.
    if (-not $reconciliationSafetyFallbackActive -and $null -ne $pendingFilteredReconciliations) {
      if (-not $reconciliationBurstActive -and
        $pendingFilteredReconciliations -ge $FilteredReconciliationBurstPendingThreshold) {
        $reconciliationBurstActive = $true
      } elseif ($reconciliationBurstActive -and
        $pendingFilteredReconciliations -le $FilteredReconciliationBurstResumeThreshold) {
        $reconciliationBurstActive = $false
      }
    }
    $activeReconciliationRequestsPerLane = if ($reconciliationSafetyFallbackActive) {
      $FilteredReconciliationFallbackRequestsPerLane
    } elseif ($reconciliationBurstActive) {
      $FilteredReconciliationBurstRequestsPerLane
    } else {
      $FilteredReconciliationRequestsPerLane
    }
    $activeNewestSharePercent = if ($reconciliationFreshnessOnlyActive) {
      100
    } else {
      [math]::Round(($activeNewestParallelBlocks / $activeParallelBlocks) * 100)
    }
    if ($filteredReconciliationDue -and -not $ingestionStoragePaused -and -not (Test-CfieProcess $filteredReconciler "ingestion reconcile:filtered-solana")) {
      $lastFilteredReconciliationStart = $observedAt
      $filteredReconciler = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "filtered-reconciler.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "filtered-reconciler.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "reconcile:filtered-solana", "--",
          "--enable-read-only-reconciliation", "--database", ".atl-data/research-db",
          "--limit", ([string]$activeReconciliationBatchSize),
          "--max-parallel-blocks", ([string]$activeParallelBlocks),
          "--newest-parallel-blocks", ([string]$activeNewestParallelBlocks),
          "--oldest-parallel-blocks", ([string]$activeOldestParallelBlocks),
          "--requests-per-lane", ([string]$activeReconciliationRequestsPerLane),
          "--maximum-passes", ([string]$activeReconciliationMaximumPasses),
          "--newest-share-percent", ([string]$activeNewestSharePercent),
          "--minimum-age-seconds", "30"
        )
    }
    $deriverRunning = Test-CfieProcess $deriver "ingestion derive:service"
    if (-not $ingestionStoragePaused -and -not $deriverRunning) {
      if ($null -ne $deriver) {
        $lastDeriverExitAt = $observedAt
        try {
          $lastDeriverExitCode = $deriver.ExitCode
        } catch {
          $lastDeriverExitCode = $null
        }
      }
      $lastDeriverStart = $observedAt
      $deriverRestartCount += 1
      $deriverRunId = $observedAt.ToUniversalTime().ToString("yyyyMMddTHHmmssfffZ")
      $deriverStdoutPath = Join-Path $runtimeRoot ("deriver-{0}.stdout.log" -f $deriverRunId)
      $deriverStderrPath = Join-Path $runtimeRoot ("deriver-{0}.stderr.log" -f $deriverRunId)
      $deriver = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput $deriverStdoutPath `
        -RedirectStandardError $deriverStderrPath `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "derive:service", "--",
          "--enable-read-only-derivation", "--output-directory", ".atl-data/cfie-service-postgres",
          "--interval-seconds", "300", "--maximum-owner-blocks", "5000",
          "--owner-extraction-parallel-jobs", ([string]$OwnerExtractionParallelJobs),
          "--owner-extraction-fallback-parallel-jobs", ([string]$OwnerExtractionFallbackParallelJobs),
          "--owner-extraction-control-path", ".atl-data/cfie-supervisor/owner-extraction-control.json",
          $(if ($EnableFullChainCapture) { "--full-chain-owner-extraction" } else { "--filtered-owner-extraction-only" }),
          "--max-runtime-seconds", "604800"
        )
    }
    if ($storageStatus -ne "CRITICAL" -and -not (Test-CfieProcess $strategyBot "strategy-worker start")) {
      $strategyBot = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "strategy-bot.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "strategy-bot.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/strategy-worker", "start", "--",
          "--enable-paper-proposal-service", "--bridge-cfie-control", "--bridge-cfie-research",
          "--maximum-cycles", "604800", "--interval-seconds", "10"
        )
    }
    if (-not (Test-CfieProcess $dashboard "@autonomous-trading-lab/dashboard start")) {
      $dashboard = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "dashboard.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "dashboard.stderr.log") `
        -ArgumentList @("--filter", "@autonomous-trading-lab/dashboard", "start")
    }
    $researchDue = $null -eq $lastResearchStart -or (($observedAt - $lastResearchStart).TotalMinutes -ge 60)
    if ($researchDue -and -not (Test-CfieProcess $research "ingestion research:run")) {
      $lastResearchStart = $observedAt
      $research = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "research.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "research.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "research:run", "--",
          "--run-research", "--protocol-database", ".atl-data/research-db",
          "--protocol-id", $ResearchProtocolId,
          "--family", "PROTOCOL_FLOW",
          "--output", "artifacts/research/pumpswap-development-latest.json"
        )
    }
    $enrichmentDue = $null -eq $lastEnrichmentStart -or (($observedAt - $lastEnrichmentStart).TotalMinutes -ge 60)
    if ($enrichmentDue -and -not (Test-CfieProcess $enrichment "run-cfie-nansen-enrichment\.ps1")) {
      $lastEnrichmentStart = $observedAt
      $enrichment = Start-Process -FilePath "powershell.exe" -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "enrichment.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "enrichment.stderr.log") `
        -ArgumentList @(
          "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
          "scripts\run-cfie-nansen-enrichment.ps1"
        )
    }
    $fundamentalsDue = $null -eq $lastFundamentalsStart -or (($observedAt - $lastFundamentalsStart).TotalMinutes -ge 60)
    if ($fundamentalsDue -and -not (Test-CfieProcess $fundamentals "ingestion fundamentals:revenue-buyback")) {
      $lastFundamentalsStart = $observedAt
      $fundamentals = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "revenue-buyback-fundamentals.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "revenue-buyback-fundamentals.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "fundamentals:revenue-buyback", "--",
          "--collect-revenue-buyback-fundamentals"
        )
    }
    $retentionDue = $null -eq $lastRetentionStart -or (
      ($observedAt - $lastRetentionStart).TotalSeconds -ge $RetentionIntervalSeconds
    )
    $backupTask = Get-ScheduledTask -TaskName "CFIE Daily PostgreSQL Backup" -ErrorAction SilentlyContinue
    $backupRunning = ($null -ne $backupTask -and $backupTask.State -eq "Running") -or
      $null -ne (Get-Process -Name "pg_dump", "pg_restore" -ErrorAction SilentlyContinue)
    if ($retentionDue -and -not $backupRunning -and -not (Test-CfieProcess $retention "ingestion retention:prune")) {
      $lastRetentionStart = $observedAt
      $retention = Start-Process -FilePath $pnpm -WindowStyle Hidden -PassThru -WorkingDirectory $workspace `
        -RedirectStandardOutput (Join-Path $runtimeRoot "retention.stdout.log") `
        -RedirectStandardError (Join-Path $runtimeRoot "retention.stderr.log") `
        -ArgumentList @(
          "--filter", "@autonomous-trading-lab/ingestion", "retention:prune", "--",
          "--enable-retention-prune", "--database-path", ".atl-data/research-db",
          "--retention-days", ([string]$RawRetentionDays), "--maximum-objects", "10000"
        )
    }
    $status = [ordered]@{
      observedAt = $observedAt.ToUniversalTime().ToString("o")
      authority = "READ_ONLY_RESEARCH"
      solanaRpcProvider = $solanaRpcProvider
      solanaRpcCredentialConfigured = $solanaRpcCredentialConfigured
      storageStatus = $storageStatus
      storageFreeGiB = $freeGiB
      storageVolumes = $storageVolumes
      databaseFreeGiB = $databaseFreeGiB
      databasePauseFreeGiB = $DatabasePauseFreeGiB
      databaseMaximumGiB = $DatabaseMaximumGiB
      databaseSizeGiB = $databaseSizeGiB
      databaseSizeSource = $databaseSizeSource
      databaseHealthGraceSeconds = $DatabaseHealthGraceSeconds
      databaseHealthFailureSeconds = $databaseHealthFailureSeconds
      lastDatabaseHealthSuccessAt = if ($null -eq $lastSuccessfulHealthAt) { $null } else { $lastSuccessfulHealthAt.ToUniversalTime().ToString("o") }
      ingestionStoragePaused = $ingestionStoragePaused
      storageWarningFreeGiB = $StorageWarningFreeGiB
      storageCriticalFreeGiB = $StorageCriticalFreeGiB
      storageDrainGiBPerDay = $storageDrainGiBPerDay
      estimatedDaysToCritical = $estimatedDaysToCritical
      storageForecastWindowMinutes = $StorageForecastWindowMinutes
      collectorPid = if ($null -eq $collector) { $null } else { $collector.Id }
      collectorRunning = Test-CfieProcess $collector "ingestion collect:service"
      filteredStreamEnabled = $filteredStreamEnabled
      filteredCollectorPid = if ($null -eq $filteredCollector) { $null } else { $filteredCollector.Id }
      filteredCollectorRunning = Test-CfieProcess $filteredCollector "ingestion observe:filtered-solana"
      lastFilteredCollectorStart = if ($null -eq $lastFilteredCollectorStart) { $null } else { $lastFilteredCollectorStart.ToUniversalTime().ToString("o") }
      filteredReconcilerPid = if ($null -eq $filteredReconciler) { $null } else { $filteredReconciler.Id }
      filteredReconcilerRunning = Test-CfieProcess $filteredReconciler "ingestion reconcile:filtered-solana"
      lastFilteredReconciliationStart = if ($null -eq $lastFilteredReconciliationStart) { $null } else { $lastFilteredReconciliationStart.ToUniversalTime().ToString("o") }
      filteredReconciliationIntervalSeconds = $FilteredReconciliationIntervalSeconds
      filteredReconciliationBatchSize = $FilteredReconciliationBatchSize
      filteredReconciliationParallelBlocks = $FilteredReconciliationParallelBlocks
      filteredReconciliationNewestParallelBlocks = $FilteredReconciliationNewestParallelBlocks
      filteredReconciliationOldestParallelBlocks = $FilteredReconciliationOldestParallelBlocks
      effectiveFilteredReconciliationParallelBlocks = $effectiveFilteredReconciliationParallelBlocks
      effectiveFilteredReconciliationNewestParallelBlocks = $effectiveFilteredReconciliationNewestParallelBlocks
      effectiveFilteredReconciliationOldestParallelBlocks = $effectiveFilteredReconciliationOldestParallelBlocks
      reconciliationFreshnessOnlyActive = $reconciliationFreshnessOnlyActive
      activeFilteredReconciliationParallelBlocks = $activeParallelBlocks
      activeFilteredReconciliationNewestParallelBlocks = $activeNewestParallelBlocks
      activeFilteredReconciliationOldestParallelBlocks = $activeOldestParallelBlocks
      filteredReconciliationMaximumPasses = $FilteredReconciliationMaximumPasses
      filteredReconciliationRequestsPerLane = $FilteredReconciliationRequestsPerLane
      filteredReconciliationBurstRequestsPerLane = $FilteredReconciliationBurstRequestsPerLane
      filteredReconciliationBurstPendingThreshold = $FilteredReconciliationBurstPendingThreshold
      filteredReconciliationBurstResumeThreshold = $FilteredReconciliationBurstResumeThreshold
      reconciliationBurstActive = $reconciliationBurstActive
      activeFilteredReconciliationBatchSize = $activeReconciliationBatchSize
      activeFilteredReconciliationMaximumPasses = $activeReconciliationMaximumPasses
      activeFilteredReconciliationRequestsPerLane = $activeReconciliationRequestsPerLane
      activeFilteredReconciliationMaximumConcurrentRequests = $activeParallelBlocks * $activeReconciliationRequestsPerLane
      filteredReconciliationNewestSharePercent = $activeNewestSharePercent
      filteredReconciliationMinimumAgeSeconds = 30
      normalizationClaimBatchSize = $NormalizationClaimBatchSize
      normalizationParallelJobs = $NormalizationParallelJobs
      normalizationWorkerPids = @(
        foreach ($workerIndex in 1..$NormalizationParallelJobs) {
          $normalizer = $normalizers[$workerIndex]
          if ($null -ne $normalizer) { $normalizer.Id }
        }
      )
      normalizationWorkersRunning = @(
        foreach ($workerIndex in 1..$NormalizationParallelJobs) {
          $normalizer = $normalizers[$workerIndex]
          $workerPattern = "ingestion normalize:service.+--worker-index\s+$workerIndex(?:\s|$)"
          if (Test-CfieProcess $normalizer $workerPattern) { $workerIndex }
        }
      ).Count
      normalizationNewestJobSharePercent = 75
      normalizationPending = $normalizationPending
      pendingOwnerExtractions = $pendingOwnerExtractions
      ownerExtractionAgeSeconds = $ownerExtractionAgeSeconds
      ownerExtractionInspectionCapped = $ownerExtractionInspectionCapped
      combinedReconciliationPending = $combinedReconciliationPending
      reconciliationBackpressureActive = $reconciliationBackpressureActive
      reconciliationPausePendingThreshold = $ReconciliationPausePendingThreshold
      reconciliationResumePendingThreshold = $ReconciliationResumePendingThreshold
      pendingFilteredReconciliations = $pendingFilteredReconciliations
      filteredCollectionBackpressureActive = $filteredCollectionBackpressureActive
      filteredCollectionPaused = $filteredCollectionPaused
      filteredCollectionPauseReason = $filteredCollectionPauseReason
      filteredCollectionEmergencyPaused = $filteredCollectionEmergencyPaused
      filteredCollectorRecoveryActive = $filteredCollectorRecoveryActive
      filteredCollectorRecoveryUntil = if ($null -eq $filteredCollectorRecoveryUntil) { $null } else { $filteredCollectorRecoveryUntil.ToUniversalTime().ToString("o") }
      filteredCollectorMode = if ($filteredCollectionPaused) {
        "BACKLOG_PAUSED"
      } elseif ($filteredCollectorRecoveryActive) {
        "RECOVERY_RAMP"
      } else {
        "LIGHTWEIGHT_FRESHNESS"
      }
      filteredTransactionDetails = "accounts"
      filteredBacklogLevel = $filteredBacklogLevel
      filteredBacklogSlopePerMinute = $filteredBacklogSlopePerMinute
      filteredBacklogPositiveGrowthSamples = $filteredBacklogPositiveGrowthSamples
      filteredBacklogProjectedMinutesToCritical = $filteredBacklogProjectedMinutesToCritical
      filteredBacklogWarningThreshold = $FilteredBacklogWarningThreshold
      filteredBacklogCriticalThreshold = $FilteredBacklogCriticalThreshold
      filteredBacklogEmergencyPauseThreshold = $FilteredBacklogEmergencyPauseThreshold
      filteredCollectionResumePendingThreshold = $FilteredBacklogResumeThreshold
      reconciliationSafetyFallbackActive = $reconciliationSafetyFallbackActive
      reconciliationSafetyFallbackReason = $reconciliationSafetyFallbackReason
      reconciliationSafeSamples = $reconciliationSafeSamples
      lastReconcilerFailed = $lastReconcilerFailed
      reclaimedStaleProcessIds = $reclaimedStaleProcessIds
      leaseRecoveryPerformed = $leaseRecoveryPerformed
      freeRamGiB = $freeRamGiB
      cpuLoadPercent = $cpuLoadPercent
      pagefileAllocatedGiB = $pagefileAllocatedGiB
      pagefileCurrentGiB = $pagefileCurrentGiB
      pagefilePeakGiB = $pagefilePeakGiB
      pagefileUsagePercent = $pagefileUsagePercent
      diskLoadPercent = $diskLoadPercent
      unsafeResourceSamples = $unsafeResourceSamples
      ownerExtractionParallelJobs = $OwnerExtractionParallelJobs
      ownerExtractionFallbackParallelJobs = $OwnerExtractionFallbackParallelJobs
      effectiveOwnerExtractionParallelJobs = $effectiveOwnerExtractionParallelJobs
      ownerExtractionSafetyFallbackActive = $ownerExtractionSafetyFallbackActive
      ownerExtractionSafetyFallbackReason = $ownerExtractionSafetyFallbackReason
      ownerExtractionSafeSamples = $ownerExtractionSafeSamples
      minimumFreeRamGiB = $MinimumFreeRamGiB
      maximumPagefileUsagePercent = $MaximumPagefileUsagePercent
      maximumSustainedCpuPercent = $MaximumSustainedCpuPercent
      maximumSustainedDiskPercent = $MaximumSustainedDiskPercent
      databaseDiskLatencyMs = $databaseDiskLatencyMs
      databaseDiskQueueLength = $databaseDiskQueueLength
      maximumSustainedDiskLatencyMs = $MaximumSustainedDiskLatencyMs
      maximumSustainedDiskQueueLength = $MaximumSustainedDiskQueueLength
      deriverPid = if ($null -eq $deriver) { $null } else { $deriver.Id }
      deriverRunning = Test-CfieProcess $deriver "ingestion derive:service"
      deriverRestartCount = $deriverRestartCount
      lastDeriverStart = if ($null -eq $lastDeriverStart) { $null } else { $lastDeriverStart.ToUniversalTime().ToString("o") }
      lastDeriverExitAt = if ($null -eq $lastDeriverExitAt) { $null } else { $lastDeriverExitAt.ToUniversalTime().ToString("o") }
      lastDeriverExitCode = $lastDeriverExitCode
      deriverStdoutPath = $deriverStdoutPath
      deriverStderrPath = $deriverStderrPath
      strategyBotPid = if ($null -eq $strategyBot) { $null } else { $strategyBot.Id }
      strategyBotRunning = Test-CfieProcess $strategyBot "strategy-worker start"
      dashboardPid = $dashboard.Id
      dashboardRunning = Test-CfieProcess $dashboard "@autonomous-trading-lab/dashboard start"
      researchPid = if ($null -eq $research) { $null } else { $research.Id }
      researchRunning = Test-CfieProcess $research "ingestion research:run"
      lastResearchStart = if ($null -eq $lastResearchStart) { $null } else { $lastResearchStart.ToUniversalTime().ToString("o") }
      enrichmentPid = if ($null -eq $enrichment) { $null } else { $enrichment.Id }
      enrichmentRunning = Test-CfieProcess $enrichment "run-cfie-nansen-enrichment\.ps1"
      lastEnrichmentStart = if ($null -eq $lastEnrichmentStart) { $null } else { $lastEnrichmentStart.ToUniversalTime().ToString("o") }
      fundamentalsPid = if ($null -eq $fundamentals) { $null } else { $fundamentals.Id }
      fundamentalsRunning = Test-CfieProcess $fundamentals "ingestion fundamentals:revenue-buyback"
      lastFundamentalsStart = if ($null -eq $lastFundamentalsStart) { $null } else { $lastFundamentalsStart.ToUniversalTime().ToString("o") }
      retentionPid = if ($null -eq $retention) { $null } else { $retention.Id }
      retentionRunning = Test-CfieProcess $retention "ingestion retention:prune"
      retentionDeferredForBackup = $retentionDue -and $backupRunning
      retentionIntervalSeconds = $RetentionIntervalSeconds
      rawRetentionDays = $RawRetentionDays
      researchProtocolId = $ResearchProtocolId
      fullChainCaptureEnabled = [bool]$EnableFullChainCapture
      lastRetentionStart = if ($null -eq $lastRetentionStart) { $null } else { $lastRetentionStart.ToUniversalTime().ToString("o") }
    }
    Write-CfieJsonAtomically -Value $status -DestinationPath (Join-Path $runtimeRoot "status.json")
    Start-Sleep -Seconds $RestartDelaySeconds
  }
} catch {
  $_ | Out-String | Set-Content -LiteralPath (Join-Path $runtimeRoot "supervisor-error.log") -Encoding utf8
  throw
} finally {
  foreach ($workerIndex in 1..$NormalizationParallelJobs) {
    $normalizer = $normalizers[$workerIndex]
    if (Test-CfieProcess $normalizer "ingestion normalize:service") {
      Stop-CfieProcessTree -TargetProcessId $normalizer.Id
    }
  }
  $managedProcesses = @(
    @{ Process = $collector; Pattern = "ingestion collect:service" },
    @{ Process = $filteredCollector; Pattern = "ingestion observe:filtered-solana" },
    @{ Process = $filteredReconciler; Pattern = "ingestion reconcile:filtered-solana" },
    @{ Process = $deriver; Pattern = "ingestion derive:service" },
    @{ Process = $strategyBot; Pattern = "strategy-worker start" },
    @{ Process = $dashboard; Pattern = "@autonomous-trading-lab/dashboard start" },
    @{ Process = $research; Pattern = "ingestion research:run" },
    @{ Process = $enrichment; Pattern = "run-cfie-nansen-enrichment\.ps1" },
    @{ Process = $fundamentals; Pattern = "ingestion fundamentals:revenue-buyback" },
    @{ Process = $retention; Pattern = "ingestion retention:prune" }
  )
  foreach ($managed in $managedProcesses) {
    if (Test-CfieProcess $managed.Process $managed.Pattern) {
      Stop-CfieProcessTree -TargetProcessId $managed.Process.Id
    }
  }
  Pop-Location
  Remove-Item Env:CFIE_DATABASE_URL -ErrorAction SilentlyContinue
  Remove-Item Env:CFIE_PROFILE_ROOT -ErrorAction SilentlyContinue
  Remove-Item Env:CFIE_SOLANA_RPC_URL -ErrorAction SilentlyContinue
  Remove-Item Env:CFIE_SOLANA_WEBSOCKET_URL -ErrorAction SilentlyContinue
}
