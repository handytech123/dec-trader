$ErrorActionPreference = "Stop"

$system = Get-CimInstance Win32_ComputerSystem
$volume = Get-Volume -DriveLetter C
if ($volume.SizeRemaining -lt 64GB) {
  throw "C: requires at least 64 GiB free before configuring the CFIE pagefile"
}

$settings = @(Get-CimInstance Win32_PageFileSetting -ErrorAction SilentlyContinue)
$snapshotPath = "C:\cfie-pagefile-pre-{0}.json" -f (Get-Date -Format "yyyyMMddTHHmmssZ")
[pscustomobject]@{
  capturedAt = (Get-Date).ToUniversalTime().ToString("o")
  automaticManagedPagefile = $system.AutomaticManagedPagefile
  settings = @($settings | Select-Object Name, InitialSize, MaximumSize)
} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $snapshotPath -Encoding utf8

Set-CimInstance -InputObject $system -Property @{ AutomaticManagedPagefile = $false } | Out-Null
$pagefile = Get-CimInstance Win32_PageFileSetting -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -eq "C:\pagefile.sys" } |
  Select-Object -First 1
if ($null -eq $pagefile) {
  $pagefile = New-CimInstance Win32_PageFileSetting -Property @{
    Name = "C:\pagefile.sys"
    InitialSize = [uint32]16384
    MaximumSize = [uint32]32768
  }
} else {
  Set-CimInstance -InputObject $pagefile -Property @{
    InitialSize = [uint32]16384
    MaximumSize = [uint32]32768
  } | Out-Null
}

$updatedSystem = Get-CimInstance Win32_ComputerSystem
$updatedPagefile = Get-CimInstance Win32_PageFileSetting |
  Where-Object { $_.Name -eq "C:\pagefile.sys" } |
  Select-Object -First 1
if (
  $updatedSystem.AutomaticManagedPagefile -ne $false -or
  $updatedPagefile.InitialSize -ne 16384 -or
  $updatedPagefile.MaximumSize -ne 32768
) {
  throw "Pagefile configuration verification failed"
}

[pscustomobject]@{
  automaticManagedPagefile = $updatedSystem.AutomaticManagedPagefile
  name = $updatedPagefile.Name
  initialSizeMiB = $updatedPagefile.InitialSize
  maximumSizeMiB = $updatedPagefile.MaximumSize
  snapshotPath = $snapshotPath
  rebootRequired = $true
} | ConvertTo-Json -Compress
