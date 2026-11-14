$ErrorActionPreference = 'Stop'

$diskNumber = 2
$expectedSerial = 'WD-WMC6Y0P277AL'
$expectedSize = [int64]1000204886016
$statePath = 'C:\cfie-replacement-format-only-state.json'
$started = Get-Date

function Write-State {
    param([string]$Status, [string]$Phase, [hashtable]$Extra = @{})
    $state = @{
        status = $Status
        phase = $Phase
        serial = $expectedSerial
        diskNumber = $diskNumber
        started = $started.ToString('o')
        updated = (Get-Date).ToString('o')
    }
    foreach ($key in $Extra.Keys) { $state[$key] = $Extra[$key] }
    $state | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
}

try {
    Write-State -Status 'RUNNING' -Phase 'IDENTITY_CHECK'
    $disk = Get-Disk -Number $diskNumber
    if ($disk.SerialNumber.Trim() -ne $expectedSerial) { throw 'Disk identity mismatch' }
    if ([int64]$disk.Size -ne $expectedSize) { throw 'Disk size mismatch' }
    if ($disk.IsBoot -or $disk.IsSystem) { throw 'Refusing system or boot disk' }

    if ($disk.PartitionStyle -eq 'RAW') {
        Initialize-Disk -Number $diskNumber -PartitionStyle GPT
    }

    $partition = Get-Partition -DiskNumber $diskNumber |
        Where-Object Type -eq 'Basic' |
        Sort-Object Size -Descending |
        Select-Object -First 1
    if ($null -eq $partition) {
        $partition = New-Partition -DiskNumber $diskNumber -UseMaximumSize -DriveLetter X
    }
    elseif ($partition.DriveLetter -ne 'X') {
        $partition | Set-Partition -NewDriveLetter X
        $partition = Get-Partition -DriveLetter X
    }

    Write-State -Status 'RUNNING' -Phase 'FULL_FORMAT'
    $diskpartScript = 'C:\cfie-format-disk2.txt'
    @(
        "select disk $diskNumber"
        'clean'
        'convert gpt'
        'create partition primary'
        'format fs=ntfs label=CFIE_TRANSFER unit=65536'
        'assign letter=X'
        'exit'
    ) | Set-Content -LiteralPath $diskpartScript -Encoding Ascii
    & diskpart.exe /s $diskpartScript 2>&1 |
        Set-Content -LiteralPath 'C:\cfie-format-disk2.log' -Encoding UTF8
    if ($LASTEXITCODE -ne 0) {
        throw "DiskPart full format failed with exit code $LASTEXITCODE"
    }

    $counter = Get-PhysicalDisk |
        Where-Object SerialNumber -eq $expectedSerial |
        Get-StorageReliabilityCounter
    if ($counter.ReadErrorsUncorrected -gt 0 -or $counter.WriteErrorsUncorrected -gt 0) {
        throw "Uncorrected errors after format: read=$($counter.ReadErrorsUncorrected), write=$($counter.WriteErrorsUncorrected)"
    }

    $volume = Get-Volume -DriveLetter X
    Write-State -Status 'COMPLETE' -Phase 'VALIDATED' -Extra @{
        completed = (Get-Date).ToString('o')
        volumeSize = [int64]$volume.Size
        volumeFree = [int64]$volume.SizeRemaining
        readErrorsTotal = $counter.ReadErrorsTotal
        readErrorsUncorrected = $counter.ReadErrorsUncorrected
        writeErrorsTotal = $counter.WriteErrorsTotal
        writeErrorsUncorrected = $counter.WriteErrorsUncorrected
    }
}
catch {
    Write-State -Status 'FAILED' -Phase 'ERROR' -Extra @{
        failed = (Get-Date).ToString('o')
        error = $_.Exception.Message
    }
    throw
}
