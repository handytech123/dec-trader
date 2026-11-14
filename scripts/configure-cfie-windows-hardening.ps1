param(
  [string]$ExpectedDiskSerial = "WD-WMC6Y0P277AL",
  [string]$DatabasePath = "X:\CFIE\PostgreSQL\data",
  [string]$PostgreSqlService = "postgresql-cfie-17"
)

$ErrorActionPreference = "Stop"

$service = Get-CimInstance Win32_Service -Filter "Name='$PostgreSqlService'"
if ($null -eq $service) {
  throw "PostgreSQL service '$PostgreSqlService' was not found"
}
if ($service.PathName -notlike "*${DatabasePath}*") {
  throw "PostgreSQL service does not point to the expected drive-X cluster"
}

$disk = Get-PhysicalDisk | Where-Object { $_.SerialNumber.Trim() -eq $ExpectedDiskSerial }
if ($null -eq $disk) {
  throw "Expected drive-X disk serial '$ExpectedDiskSerial' was not found"
}
if ($disk.HealthStatus -ne "Healthy") {
  throw "Expected drive-X disk is not healthy"
}
if (-not (Test-Path -LiteralPath $DatabasePath -PathType Container)) {
  throw "Expected PostgreSQL data directory '$DatabasePath' was not found"
}

$snapshotPath = "C:\cfie-windows-hardening-pre-$((Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')).json"
$defenderPreference = Get-MpPreference
$snapshot = [ordered]@{
  capturedAt = (Get-Date).ToUniversalTime().ToString("o")
  activePowerScheme = (& powercfg.exe /getactivescheme | Out-String).Trim()
  diskIdlePolicy = (& powercfg.exe /query SCHEME_CURRENT SUB_DISK DISKIDLE | Out-String).Trim()
  service = [ordered]@{
    name = $service.Name
    state = $service.State
    startMode = $service.StartMode
    pathName = $service.PathName
    delayedAutoStart = (Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Services\$PostgreSqlService" -Name DelayedAutoStart -ErrorAction SilentlyContinue).DelayedAutoStart
    failureActions = (& sc.exe qfailure $PostgreSqlService | Out-String).Trim()
  }
  defenderExclusionPath = @($defenderPreference.ExclusionPath)
  updateActiveHours = [ordered]@{
    start = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings" -Name ActiveHoursStart -ErrorAction SilentlyContinue).ActiveHoursStart
    end = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings" -Name ActiveHoursEnd -ErrorAction SilentlyContinue).ActiveHoursEnd
  }
}
$snapshot | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $snapshotPath -Encoding utf8

# A database disk must not be spun down while the server is on AC power.
& powercfg.exe /setacvalueindex SCHEME_CURRENT SUB_DISK DISKIDLE 0 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Failed to disable AC disk idle timeout" }
& powercfg.exe /setactive SCHEME_CURRENT | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Failed to reactivate the current power scheme" }

# Allow external volumes to enumerate before PostgreSQL starts after boot, and
# recover from a genuine service crash without immediately entering a restart loop.
& sc.exe config $PostgreSqlService start= delayed-auto | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Failed to configure delayed automatic start" }
& sc.exe failure $PostgreSqlService reset= 86400 actions= restart/60000/restart/120000/restart/300000 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Failed to configure service recovery actions" }
& sc.exe failureflag $PostgreSqlService 1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Failed to apply service recovery to non-crash failures" }

# PostgreSQL protects data integrity itself. Real-time scanning of its mutable
# data directory can create checkpoint latency and file-lock contention.
if (@($defenderPreference.ExclusionPath) -notcontains $DatabasePath) {
  Add-MpPreference -ExclusionPath $DatabasePath
}

# Keep Windows Update inside active hours for the authorized overnight test.
$updateSettingsPath = "HKLM:\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings"
Set-ItemProperty -LiteralPath $updateSettingsPath -Name SmartActiveHoursState -Type DWord -Value 0
Set-ItemProperty -LiteralPath $updateSettingsPath -Name ActiveHoursStart -Type DWord -Value 22
Set-ItemProperty -LiteralPath $updateSettingsPath -Name ActiveHoursEnd -Type DWord -Value 8

$verifiedService = Get-CimInstance Win32_Service -Filter "Name='$PostgreSqlService'"
$verifiedPreference = Get-MpPreference
$diskIdle = (& powercfg.exe /query SCHEME_CURRENT SUB_DISK DISKIDLE | Out-String)
if ($diskIdle -notmatch 'Current AC Power Setting Index: 0x00000000') {
  throw "AC disk idle timeout verification failed"
}
if ((Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Services\$PostgreSqlService" -Name DelayedAutoStart).DelayedAutoStart -ne 1) {
  throw "Delayed automatic start verification failed"
}
if (@($verifiedPreference.ExclusionPath) -notcontains $DatabasePath) {
  throw "Defender database-directory exclusion verification failed"
}

[pscustomobject][ordered]@{
  snapshotPath = $snapshotPath
  diskSerial = $disk.SerialNumber.Trim()
  diskHealth = $disk.HealthStatus
  diskIdleOnAcDisabled = $true
  serviceState = $verifiedService.State
  serviceStartMode = $verifiedService.StartMode
  delayedAutoStart = $true
  serviceRecoveryActions = (& sc.exe qfailure $PostgreSqlService | Out-String).Trim()
  defenderExclusionPath = $DatabasePath
  updateActiveHours = "22:00-08:00"
} | ConvertTo-Json -Depth 6
