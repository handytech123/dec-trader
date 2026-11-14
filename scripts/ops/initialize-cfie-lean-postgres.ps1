param(
  [string]$Server = "Zitro-Server.local",
  [string]$DataDirectory = "X:\CFIE\PostgreSQL\data",
  [string]$PostgresBin = "Z:\CFIE\PostgreSQL\17\bin"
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

function ConvertTo-PowerShellEncodedCommand([string]$Script) {
  [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($Script))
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

if ($DataDirectory -ne "X:\CFIE\PostgreSQL\data") {
  throw "Refusing to initialize an unexpected data directory"
}
if ($PostgresBin -ne "Z:\CFIE\PostgreSQL\17\bin") {
  throw "Refusing to use an unexpected PostgreSQL binary directory"
}

$remoteScript = @'
$ErrorActionPreference = "Stop"
$dataDirectory = "X:\CFIE\PostgreSQL\data"
$postgresBin = "Z:\CFIE\PostgreSQL\17\bin"
$passwordPath = "C:\cfie-initdb-password.tmp"
$password = [Console]::In.ReadToEnd()
if ([string]::IsNullOrWhiteSpace($password)) { throw "PostgreSQL password input was empty" }
$password = $password.TrimEnd("`r", "`n")
try {
  [IO.File]::WriteAllText($passwordPath, $password, [Text.UTF8Encoding]::new($false))
  & icacls.exe $passwordPath /inheritance:r /grant:r "SYSTEM:F" "$env:USERNAME`:F" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Could not restrict the temporary password file ACL" }

  $stale = @(Get-CimInstance Win32_Process -Filter "Name='initdb.exe'" | Where-Object {
    $_.CommandLine -like "*X:\CFIE\PostgreSQL\data*"
  })
  foreach ($process in $stale) {
    Stop-Process -Id ([int]$process.ProcessId) -Force -ErrorAction Stop
  }
  if ($stale.Count -gt 0) { Start-Sleep -Seconds 2 }

  if (Test-Path -LiteralPath $dataDirectory) {
    $resolved = (Resolve-Path -LiteralPath $dataDirectory).Path
    if ($resolved -ne "X:\CFIE\PostgreSQL\data") { throw "Resolved data directory did not match the authorized target" }
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }
  New-Item -ItemType Directory -Path $dataDirectory -Force | Out-Null

  $initdb = Join-Path $postgresBin "initdb.exe"
  & $initdb -D $dataDirectory -U postgres --encoding=UTF8 --data-checksums --auth-local=scram-sha-256 --auth-host=scram-sha-256 "--pwfile=$passwordPath"
  if ($LASTEXITCODE -ne 0) { throw "initdb failed with exit code $LASTEXITCODE" }
  if (-not (Test-Path -LiteralPath (Join-Path $dataDirectory "PG_VERSION"))) { throw "initdb did not create PG_VERSION" }
  Write-Output "CFIE_LEAN_INITDB_COMPLETE"
} finally {
  $password = $null
  if (Test-Path -LiteralPath $passwordPath) { Remove-Item -LiteralPath $passwordPath -Force }
}
'@

$encodedRemoteScript = ConvertTo-PowerShellEncodedCommand -Script $remoteScript
$password = Read-CfieWindowsDpapiSecret -Path $secretPath
try {
  $startInfo = [Diagnostics.ProcessStartInfo]::new()
  $startInfo.FileName = "ssh.exe"
  $startInfo.Arguments = "-o BatchMode=yes -o ConnectTimeout=15 $Server powershell -NoProfile -EncodedCommand $encodedRemoteScript"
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
    throw "Remote initdb failed with SSH exit code $($process.ExitCode): $stderr"
  }
  $stdout
} finally {
  $password = $null
}
