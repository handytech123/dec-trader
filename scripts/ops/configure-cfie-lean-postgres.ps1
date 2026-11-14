param(
  [string]$Server = "Zitro-Server.local",
  [string]$ClientAddress = "192.168.1.13"
)

$ErrorActionPreference = "Stop"

function Read-CfieWindowsDpapiSecret([string]$Path) {
  Add-Type -AssemblyName System.Security
  $serialized = (Get-Content -LiteralPath $Path -Raw).Trim()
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

if ($ClientAddress -notmatch '^192\.168\.1\.[0-9]{1,3}$') {
  throw "The client address must be an explicit LAN IPv4 address"
}

$workspace = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$profileRoot = Split-Path (Split-Path (Split-Path $workspace -Parent) -Parent) -Parent
$secretCandidates = @(
  (Join-Path $env:LOCALAPPDATA "CFIE\cfie-postgres-password.dpapi"),
  (Join-Path $profileRoot "AppData\Local\CFIE\cfie-postgres-password.dpapi"),
  (Join-Path $workspace ".atl-data\secrets\cfie-postgres-password.dpapi")
)
$secretPath = $secretCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ([string]::IsNullOrWhiteSpace($secretPath)) {
  throw "Protected CFIE PostgreSQL credential is missing"
}

$remoteScriptPath = Join-Path $PSScriptRoot "remote-configure-cfie-lean-postgres.ps1"
$remoteDestination = "C:\cfie-remote-configure-lean-postgres.ps1"
& scp.exe -q $remoteScriptPath "${Server}:$remoteDestination"
if ($LASTEXITCODE -ne 0) { throw "Could not stage the remote configuration script" }
$password = Read-CfieWindowsDpapiSecret -Path $secretPath
try {
  $startInfo = [Diagnostics.ProcessStartInfo]::new()
  $startInfo.FileName = "ssh.exe"
  $startInfo.Arguments = "-o BatchMode=yes -o ConnectTimeout=15 $Server powershell -NoProfile -ExecutionPolicy Bypass -File $remoteDestination -ClientAddress $ClientAddress"
  $startInfo.UseShellExecute = $false
  $startInfo.RedirectStandardInput = $true
  $startInfo.RedirectStandardOutput = $true
  $startInfo.RedirectStandardError = $true
  $process = [Diagnostics.Process]::new()
  $process.StartInfo = $startInfo
  if (-not $process.Start()) { throw "Could not start SSH" }
  $process.StandardInput.Write($password)
  $process.StandardInput.Close()
  $stdout = $process.StandardOutput.ReadToEnd()
  $stderr = $process.StandardError.ReadToEnd()
  $process.WaitForExit()
  if ($process.ExitCode -ne 0) {
    throw "Remote PostgreSQL configuration failed with SSH exit code $($process.ExitCode): $stderr"
  }
  $stdout
} finally {
  $password = $null
  & ssh.exe -o BatchMode=yes -o ConnectTimeout=15 $Server powershell -NoProfile -Command "Remove-Item -LiteralPath '$remoteDestination' -Force -ErrorAction SilentlyContinue" | Out-Null
}
