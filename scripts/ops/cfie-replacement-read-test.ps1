$ErrorActionPreference = 'Stop'

$device = '\\.\PhysicalDrive2'
$expectedSerial = 'WD-WMC6Y0P277AL'
$statePath = 'C:\cfie-replacement-read-test.json'
$disk = Get-Disk -Number 2

if ($disk.SerialNumber.Trim() -ne $expectedSerial) {
    throw 'Disk identity mismatch'
}

if ($disk.IsBoot -or $disk.IsSystem -or $disk.PartitionStyle -ne 'RAW') {
    throw 'Disk safety gate failed'
}

$length = [int64]$disk.Size
$buffer = New-Object byte[] (8MB)
$read = [int64]0
$started = Get-Date

@{
    status = 'RUNNING'
    serial = $expectedSerial
    diskNumber = 2
    bytesRead = 0
    totalBytes = $length
    started = $started.ToString('o')
} | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8

$stream = [System.IO.File]::Open(
    $device,
    [System.IO.FileMode]::Open,
    [System.IO.FileAccess]::Read,
    [System.IO.FileShare]::ReadWrite
)

try {
    while ($read -lt $length) {
        $remaining = $length - $read
        $want = if ($remaining -lt [int64]$buffer.Length) {
            [int]$remaining
        }
        else {
            $buffer.Length
        }
        $count = $stream.Read($buffer, 0, $want)
        if ($count -le 0) {
            throw "Unexpected end of device at byte $read"
        }

        $read += $count
        if (($read % (8GB)) -lt $buffer.Length) {
            $elapsed = ((Get-Date) - $started).TotalSeconds
            $rate = if ($elapsed -gt 0) { [math]::Round($read / $elapsed, 0) } else { 0 }
            @{
                status = 'RUNNING'
                serial = $expectedSerial
                diskNumber = 2
                bytesRead = $read
                totalBytes = $length
                percent = [math]::Round(($read * 100.0 / $length), 2)
                bytesPerSecond = $rate
                started = $started.ToString('o')
                updated = (Get-Date).ToString('o')
            } | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
        }
    }

    @{
        status = 'COMPLETE'
        serial = $expectedSerial
        diskNumber = 2
        bytesRead = $read
        totalBytes = $length
        percent = 100
        started = $started.ToString('o')
        completed = (Get-Date).ToString('o')
    } | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
}
catch {
    @{
        status = 'FAILED'
        serial = $expectedSerial
        diskNumber = 2
        bytesRead = $read
        totalBytes = $length
        error = $_.Exception.Message
        started = $started.ToString('o')
        failed = (Get-Date).ToString('o')
    } | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
    throw
}
finally {
    $stream.Dispose()
}
