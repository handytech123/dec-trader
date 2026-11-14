import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("Windows supervisor process identity", () => {
  it("uses 5,000/4,000 hysteresis for the combined reconciliation backlog", () => {
    const nextState = (active: boolean, combinedPending: number): boolean =>
      active ? combinedPending > 4_000 : combinedPending > 5_000;

    expect(nextState(false, 5_000)).toBe(false);
    expect(nextState(false, 5_001)).toBe(true);
    expect(nextState(true, 4_001)).toBe(true);
    expect(nextState(true, 4_000)).toBe(false);
  });

  it("uses 2,000/1,000 hysteresis for the bounded reconciliation request burst", () => {
    const nextState = (active: boolean, filteredPending: number): boolean => {
      if (!active && filteredPending >= 2_000) return true;
      if (active && filteredPending <= 1_000) return false;
      return active;
    };

    expect(nextState(false, 1_999)).toBe(false);
    expect(nextState(false, 2_000)).toBe(true);
    expect(nextState(true, 1_001)).toBe(true);
    expect(nextState(true, 1_000)).toBe(false);
  });

  it("validates command identity instead of trusting reusable process ids", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain("function Test-CfieProcess");
    expect(script).toContain("Get-CimInstance Win32_Process");
    expect(script).toContain("$actual.CommandLine -match $CommandPattern");
    expect(script).not.toContain(".HasExited");
  });

  it("prevents duplicate supervisors and reclaims stale CFIE service roots", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain('"Local\\CFIEReadOnlySupervisor"');
    expect(script).toContain("function Stop-StaleCfieServiceRoots");
    expect(script).toContain("function Test-CfieProcessDescendsFrom");
    expect(script).toContain("Stop-CfieProcessTree -TargetProcessId");
    expect(script).toContain("reclaimedStaleProcessIds = $reclaimedStaleProcessIds");
    expect(script).toContain("operations:recover-leases");
    expect(script).toContain("leaseRecoveryPerformed = $leaseRecoveryPerformed");
  });

  it("runs exactly four parser-v4 normalization lanes in separate supervised processes", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain("[int]$NormalizationParallelJobs = 4");
    expect(script).toContain('"--external-derivation", "--external-normalization"');
    expect(script).toContain('"normalize:service"');
    expect(script).toContain('"--enable-read-only-normalization"');
    expect(script).toContain("foreach ($workerIndex in 1..$NormalizationParallelJobs)");
    expect(script).toContain('"--worker-index", ([string]$workerIndex)');
    expect(script).toContain("normalizationWorkersRunning");
  });

  it("decrypts the PostgreSQL credential without PowerShell module autoloading", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain("function Read-CfieWindowsDpapiSecureString");
    expect(script).toContain("[System.Security.Cryptography.ProtectedData]::Unprotect");
    expect(script).not.toContain("ConvertTo-SecureString");
  });

  it("recovers named handoff leases even if a failed start replaced the local owner manifest", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const recoveryCli = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/recover-service-leases-cli.ts"),
      "utf8",
    );
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const database = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/database.ts"),
      "utf8",
    );
    expect(recoveryCli).toContain("recoverCollectionServiceLeaseForSupervisorHandoff");
    expect(database).toContain("public async recoverCollectionServiceLeaseForSupervisorHandoff");
    expect(database).toContain("WHERE service_name = $1 AND status = 'RUNNING'");
    expect(database).toContain("SUPERVISOR_HANDOFF_RECOVERY");
  });

  it("monitors workspace and backups while enforcing a remote database ceiling", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain('backups = "Z:\\CFIE\\backups"');
    expect(script).toContain("storageVolumes = $storageVolumes");
    expect(script).toContain('purpose = "database"');
    expect(script).toContain('root = "postgresql://${databaseHost}:5432/cfie_research"');
    expect(script).toContain("databaseFreeGiB = $databaseFreeGiB");
    expect(script).toContain("[int]$DatabasePauseFreeGiB = 100");
    expect(script).toContain("[int]$DatabaseMaximumGiB = 700");
    expect(script).toContain("databaseSizeGiB = $databaseSizeGiB");
    expect(script).toContain("[int]$DatabaseHealthGraceSeconds = 300");
    expect(script).toContain("[int]$DashboardHealthTimeoutSeconds = 15");
    expect(script).toContain("-TimeoutSec $DashboardHealthTimeoutSeconds");
    expect(script).toContain("databaseSizeSource = $databaseSizeSource");
    expect(script).toContain('"LAST_KNOWN_GOOD"');
    expect(script).toContain("$databaseHealthFailureSeconds -le $DatabaseHealthGraceSeconds");
    expect(script).toContain("[int]$response.StatusCode -ne 503");
    expect(script).toContain("$_.ErrorDetails.Message");
    expect(script).toContain("$response.GetResponseStream()");
    expect(script).toContain("$healthSnapshot = $responseBody | ConvertFrom-Json");
    expect(script).toContain("ingestionStoragePaused = $ingestionStoragePaused");
    expect(script).toContain("$databaseFreeGiB -le $DatabasePauseFreeGiB");
    expect(script).toContain('"--max-general-outcome-events-per-cycle", "0"');
    expect(script).toContain('"--max-general-benchmark-events-per-cycle", "0"');
    expect(script).toContain("[int]$RetentionIntervalSeconds = 300");
    expect(script).toContain('Get-Process -Name "pg_dump", "pg_restore"');
    expect(script).toContain('Get-ScheduledTask -TaskName "CFIE Daily PostgreSQL Backup"');
    expect(script).toContain('$backupTask.State -eq "Running"');
    expect(script).toContain("available = $null -ne $databaseSizeGiB");
    expect(script).toContain('"retention:prune"');
    expect(script).toContain("[int]$RawRetentionDays = 3");
    expect(script).toContain('[string]$ResearchProtocolId = "protocol_2B3KFFH7GQ8VJTA0VX0A7TX42R"');
    expect(script).toContain('"--protocol-id", $ResearchProtocolId');
    expect(script).toContain("researchProtocolId = $ResearchProtocolId");
    expect(script).toContain(
      '"--retention-days", ([string]$RawRetentionDays), "--maximum-objects", "10000"',
    );
    expect(script).toContain('"--disable-full-chain-capture"');
    expect(script).not.toContain('"--enable-paper-style-lab"');
    expect(script).not.toContain('"--paper-lab-interval-seconds"');
    expect(script).toContain("fullChainCaptureEnabled = [bool]$EnableFullChainCapture");
    expect(script).toContain("retentionDeferredForBackup = $retentionDue -and $backupRunning");
    expect(script).toContain("[int]$StorageForecastWindowMinutes = 60");
    expect(script).toContain("$StorageForecastWindowMinutes / 1440");
  });

  it("starts the metered filtered stream only after bounded validation", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/run-cfie-supervisor.ps1"),
      "utf8",
    );
    expect(script).toContain("helius-enhanced-websocket.enabled");
    expect(script).toContain(
      "$filteredCollectorDue -and -not $filteredCollectionPaused -and -not $ingestionStoragePaused",
    );
    expect(script).toContain("$filteredCollectorDue = $filteredStreamEnabled -and -not (");
    expect(script).toContain('"--transaction-details", "accounts"');
    expect(script).toContain('"--max-bytes", ([string]$filteredCollectorMaxBytes)');
    expect(script).toContain(
      '"--entity-manifest", "config/solana-filtered-stream.production.json"',
    );
    expect(script).toContain('"reconcile:filtered-solana"');
    expect(script).toContain("$FilteredReconciliationIntervalSeconds");
    expect(script).toContain("$FilteredReconciliationBatchSize");
    expect(script).toContain("$FilteredReconciliationParallelBlocks");
    expect(script).toContain("$FilteredReconciliationMaximumPasses");
    expect(script).toContain("[int]$FilteredReconciliationBatchSize = 250");
    expect(script).toContain("[int]$FilteredReconciliationParallelBlocks = 4");
    expect(script).toContain("[int]$FilteredReconciliationNewestParallelBlocks = 3");
    expect(script).toContain("[int]$FilteredReconciliationOldestParallelBlocks = 1");
    expect(script).toContain("[int]$FilteredReconciliationRequestsPerLane = 2");
    expect(script).toContain("[int]$FilteredReconciliationBurstRequestsPerLane = 4");
    expect(script).toContain("[int]$FilteredReconciliationBurstPendingThreshold = 2000");
    expect(script).toContain("[int]$FilteredReconciliationBurstResumeThreshold = 1000");
    expect(script).toContain("[int]$FilteredReconciliationMaximumPasses = 20");
    expect(script).toContain("[int]$FilteredReconciliationFallbackBatchSize = 100");
    expect(script).toContain("[int]$FilteredReconciliationFallbackMaximumPasses = 10");
    expect(script).toContain("[int]$ReconciliationSafeSampleLimit = 10");
    expect(script).toContain("$filteredReconciliationDue -and -not $ingestionStoragePaused");
    expect(script).toContain(
      "$reconciliationFreshnessOnlyActive = $reconciliationBackpressureActive",
    );
    expect(script).toContain('"--newest-parallel-blocks"');
    expect(script).toContain('"--oldest-parallel-blocks"');
    expect(script).toContain("$NormalizationClaimBatchSize");
    expect(script).toContain("$NormalizationParallelJobs");
    expect(script).toContain("[int]$NormalizationParallelJobs = 4");
    expect(script).toContain("[int]$OwnerExtractionParallelJobs = 12");
    expect(script).toContain("[int]$OwnerExtractionFallbackParallelJobs = 10");
    expect(script).toContain("[int]$FilteredReconciliationFallbackRequestsPerLane = 1");
    expect(script).toContain('"--owner-extraction-control-path"');
    expect(script).toContain("ownerExtractionSafetyFallbackActive");
    expect(script).toContain("[int]$ReconciliationPausePendingThreshold = 5000");
    expect(script).toContain("[int]$ReconciliationResumePendingThreshold = 4000");
    expect(script).toContain("$reconciliationBackpressureActive");
    expect(script).toContain("function Get-CfieReconciliationBackpressureState");
    expect(script).toContain(
      "$combinedReconciliationPending = $normalizationPending + $pendingFilteredReconciliations",
    );
    expect(script).toContain("return $CombinedPending -gt $PauseThreshold");
    expect(script).toContain("return $CombinedPending -gt $ResumeThreshold");
    expect(script).toContain("combinedReconciliationPending = $combinedReconciliationPending");
    expect(script).toContain("pendingOwnerExtractions = $pendingOwnerExtractions");
    expect(script).toContain("ownerExtractionAgeSeconds = $ownerExtractionAgeSeconds");
    expect(script).toContain("ownerExtractionInspectionCapped = $ownerExtractionInspectionCapped");
    expect(script).toContain(
      "$activeReconciliationBatchSize = if ($reconciliationSafetyFallbackActive)",
    );
    expect(script).toContain(
      "$activeReconciliationMaximumPasses = if ($reconciliationSafetyFallbackActive)",
    );
    expect(script).toContain("$FilteredReconciliationFallbackBatchSize");
    expect(script).toContain("$FilteredReconciliationFallbackMaximumPasses");
    expect(script).toContain("$reconciliationSafeSamples += 1");
    expect(script).toContain("$reconciliationSafeSamples -ge $ReconciliationSafeSampleLimit");
    expect(script).toContain("activeFilteredReconciliationBatchSize");
    expect(script).toContain("activeFilteredReconciliationMaximumPasses");
    expect(script).toContain("activeFilteredReconciliationRequestsPerLane");
    expect(script).toContain("reconciliationBurstActive");
    expect(script).toContain('"--requests-per-lane"');
    expect(script).not.toContain("[math]::Min(25, $FilteredReconciliationBatchSize)");
    expect(script).not.toContain(
      "$activeReconciliationMaximumPasses = if ($reconciliationFreshnessOnlyActive) { 1 }",
    );
    expect(script).not.toContain("$normalizationPending -gt $ReconciliationPausePendingThreshold");
    expect(script).not.toContain("$normalizationPending -le $ReconciliationResumePendingThreshold");
    expect(script).toContain("$previousStatus.reconciliationBackpressureActive");
    expect(script).toContain("$filteredCollectionBackpressureActive");
    expect(script).toContain("[int]$FilteredBacklogWarningThreshold = 6000");
    expect(script).toContain("[int]$FilteredBacklogCriticalThreshold = 10000");
    expect(script).toContain("[int]$FilteredBacklogEmergencyPauseThreshold = 20000");
    expect(script).toContain("[int]$FilteredBacklogProjectedPauseMinutes = 20");
    expect(script).toContain("[int]$FilteredBacklogGrowthSampleLimit = 3");
    expect(script).toContain("[int]$FilteredCollectorRecoveryRampMinutes = 15");
    expect(script).toContain(
      "$pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold",
    );
    expect(script).toContain("$pendingFilteredReconciliations -le $FilteredBacklogResumeThreshold");
    expect(script).toContain("$previousStatus.filteredCollectionBackpressureActive");
    expect(script).toContain(
      "[bool]$previousStatus.filteredCollectionBackpressureActive -or $pendingFilteredReconciliations -gt $FilteredBacklogWarningThreshold",
    );
    expect(script).toContain("reconciliationSafetyFallbackActive");
    expect(script).toContain("[int]$MinimumFreeRamGiB = 8");
    expect(script).toContain("$unsafeResourceSamples -ge $UnsafeResourceSampleLimit");
    expect(script).toContain("filteredBacklogSlopePerMinute = $filteredBacklogSlopePerMinute");
    expect(script).toContain("filteredCollectionPaused = $filteredCollectionPaused");
    expect(script).toContain("filteredCollectionPauseReason = $filteredCollectionPauseReason");
    expect(script).toContain('"CRITICAL_BACKLOG"');
    expect(script).not.toContain('"PROJECTED_CRITICAL_BACKLOG"');
    expect(script).not.toContain(
      "elseif (-not $filteredCollectionPaused -and $projectedCriticalPause)",
    );
    expect(script).toContain('"RECOVERY_RAMP"');
    expect(script).toContain(
      "$pendingFilteredReconciliations -ge $FilteredBacklogCriticalThreshold",
    );
    expect(script).toContain("$pendingFilteredReconciliations -le $FilteredBacklogResumeThreshold");
    expect(script).toContain("$FilteredCollectorRecoveryMaxMessages");
    expect(script).toContain("$FilteredCollectorRecoveryMaxBytes");
    expect(script).toContain("databaseDiskLatencyMs = $databaseDiskLatencyMs");
    expect(script).toContain("databaseDiskQueueLength = $databaseDiskQueueLength");
    expect(script).not.toContain(
      '$resourcePressureReasons += "disk at or above ${MaximumSustainedDiskPercent}%"',
    );
    expect(script).toContain(
      '-not (Test-CfieProcess $filteredReconciler "ingestion reconcile:filtered-solana")',
    );
    expect(script).toContain("$deriverRestartCount += 1");
    expect(script).toContain('("deriver-{0}.stdout.log" -f $deriverRunId)');
    expect(script).toContain('("deriver-{0}.stderr.log" -f $deriverRunId)');
    expect(script).toContain("lastDeriverExitCode = $lastDeriverExitCode");
    expect(script).toContain("deriverStderrPath = $deriverStderrPath");
  });
});

describe("Windows PostgreSQL backup safety", () => {
  it("verifies the created backup in its resolved output directory", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/backup-cfie-postgres.ps1"),
      "utf8",
    );
    expect(script).toContain("-BackupDirectory $backupRoot -BackupPath $finalPath");
    expect(script).not.toContain("-BackupDirectory $BackupDirectory");
  });

  it("keeps the newest verified backup while pruning for capacity", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/backup-cfie-postgres.ps1"),
      "utf8",
    );
    expect(script).toContain("latest-verification.json");
    expect(script).toContain("Select-Object -Skip 1");
    expect(script).toContain("newest complete backup is not verified");
    expect(script).toContain('[string]$OutputDirectory = "Z:\\CFIE\\backups"');
    expect(script).toContain('$approvedExternalRoot = "Z:\\CFIE\\backups"');
  });

  it("does not terminate a valid large backup after eight hours", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const script = await readFile(
      resolve(process.cwd(), "scripts/register-cfie-operations.ps1"),
      "utf8",
    );
    expect(script).toContain("$backupSettings");
    expect(script).toContain("-ExecutionTimeLimit ([TimeSpan]::Zero)");
    expect(script).not.toContain("-ExecutionTimeLimit (New-TimeSpan -Hours 8)");
  });
});
