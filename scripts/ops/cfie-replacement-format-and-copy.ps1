$ErrorActionPreference = 'Stop'

$diskNumber = 2
$expectedSerial = 'WD-WMC6Y0P277AL'
$expectedSize = [int64]1000204886016
$source = 'Z:\CFIE\backups\cfie-20261019T032723Z.dump'
$destinationDirectory = 'X:\CFIE\backups'
$destination = 'X:\CFIE\backups\cfie-20261019T032723Z.dump'
$expectedBackupSize = [int64]495430185696
$expectedBackupHash = '0afde6523acbe77dccc219fa0d1e516a379eeda93f8a5b5c70aa369d01d10913'
$statePath = 'C:\cfie-replacement-format-copy-state.json'
$copyLog = 'C:\cfie-replacement-backup-copy.log'
$started = Get-Date

function Write-State {
    param(
        [string]$Status,
        [string]$Phase,
        [hashtable]$Extra = @{}
    )

    $state = @{
        status = $Status
        phase = $Phase
        diskNumber = $diskNumber
        serial = $expectedSerial
        started = $started.ToString('o')
        updated = (Get-Date).ToString('o')
    }

    foreach ($key in $Extra.Keys) {
        $state[$key] = $Extra[$key]
    }

    $state | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
}

try {
    Write-State -Status 'RUNNING' -Phase 'IDENTITY_CHECK'

    $disk = Get-Disk -Number $diskNumber
    if ($disk.SerialNumber.Trim() -ne $expectedSerial) {
        throw "Disk identity mismatch: $($disk.SerialNumber.Trim())"
    }
    if ([int64]$disk.Size -ne $expectedSize) {
        throw "Disk size mismatch: $($disk.Size)"
    }
    if ($disk.IsBoot -or $disk.IsSystem) {
        throw 'Refusing to erase a boot or system disk'
    }
    if (-not (Test-Path -LiteralPath $source)) {
        throw "Source backup is missing: $source"
    }
    $sourceItem = Get-Item -LiteralPath $source
    if ([int64]$sourceItem.Length -ne $expectedBackupSize) {
        throw "Source backup size mismatch: $($sourceItem.Length)"
    }

    Write-State -Status 'RUNNING' -Phase 'ERASE_AND_INITIALIZE'
    if ($disk.PartitionStyle -ne 'RAW') {
        Clear-Disk -Number $diskNumber -RemoveData -RemoveOEM -Confirm:$false
    }
    Initialize-Disk -Number $diskNumber -PartitionStyle GPT
    New-Partition -DiskNumber $diskNumber -UseMaximumSize -DriveLetter X | Out-Null

    Write-State -Status 'RUNNING' -Phase 'FULL_FORMAT'
    Format-Volume -DriveLetter X -FileSystem NTFS -NewFileSystemLabel 'CFIE_TRANSFER' -AllocationUnitSize 65536 -Full -Force -Confirm:$false | Out-Null

    $counter = Get-PhysicalDisk | Where-Object SerialNumber -eq $expectedSerial | Get-StorageReliabilityCounter
    if ($counter.ReadErrorsUncorrected -gt 0 -or $counter.WriteErrorsUncorrected -gt 0) {
        throw "Uncorrected errors after full format: read=$($counter.ReadErrorsUncorrected), write=$($counter.WriteErrorsUncorrected)"
    }

    Write-State -Status 'RUNNING' -Phase 'COPY_BACKUP'
    New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null
    & robocopy.exe (Split-Path -Parent $source) $destinationDirectory (Split-Path -Leaf $source) /J /Z /R:2 /W:10 /COPY:DAT /DCOPY:T /TEE /LOG:$copyLog
    $robocopyExit = $LASTEXITCODE
    if ($robocopyExit -ge 8) {
        throw "Robocopy failed with exit code $robocopyExit"
    }

    $destinationItem = Get-Item -LiteralPath $destination
    if ([int64]$destinationItem.Length -ne $expectedBackupSize) {
        throw "Destination backup size mismatch: $($destinationItem.Length)"
    }

    Write-State -Status 'RUNNING' -Phase 'HASH_BACKUP' -Extra @{ robocopyExit = $robocopyExit }
    $actualHash = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $expectedBackupHash) {
        throw "Destination SHA256 mismatch: $actualHash"
    }

    Write-State -Status 'COMPLETE' -Phase 'VERIFIED' -Extra @{
        completed = (Get-Date).ToString('o')
        robocopyExit = $robocopyExit
        destinationBytes = [int64]$destinationItem.Length
        sha256 = $actualHash
    }
}
catch {
    Write-State -Status 'FAILED' -Phase 'ERROR' -Extra @{
        failed = (Get-Date).ToString('o')
        error = $_.Exception.Message
    }
    throw
}
