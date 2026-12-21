# Creates the "show sessions" folder: copies four approved files from ..\assets into -Target, under their final names.
# It only creates what is missing. It never overwrites, deletes or renames anything, and it runs none of the files.
#   install-button.ps1 -Target <full folder path>
#   install-button.ps1 -Target <full folder path> -DryRun   only show what would happen
# Exit: 0 done / already ready / dry run, 1 refused (nothing changed), 3 unexpected error.
[CmdletBinding(PositionalBinding = $false)]
param(
  [string]$Target = '',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
trap {
  Write-Host ("Something went wrong and the install stopped: {0}" -f $_.Exception.Message) -ForegroundColor Red
  Write-Host 'No existing file was overwritten or deleted. You can run again to see what is missing.'
  exit 3
}

# asset name, name in the target folder, approved SHA256
$files = @(
  @{ asset = 'show-sessions.ps1'; name = 'show-sessions.ps1'; sha = '7781A9564826D2BDB694B9EBC7AB21FCDD3B82F5A2CFAE8A383B7708F14A444F' }
  @{ asset = 'show.cmd';          name = 'Show sessions.cmd';     sha = '9B7CCF9A0318B30D5F1D15B3EF549036B3BA0464B9E3EF9D6ABC1BF5062A0E1D' }
  @{ asset = 'undo.cmd';          name = 'Undo show.cmd';      sha = '095D9404A27BECB8ADD37DCDF67DDDD67D2B5612873CE70A43E269171EC716A6' }
  @{ asset = 'guide.md';          name = 'Guide.md';          sha = '41A1E3FCAF5FC816C1B0D4230EC43B5A1870464BC6924308E66707B1D2383C9F' }
)

function Stop-Refused([string]$why) {
  Write-Host $why -ForegroundColor Yellow
  Write-Host 'Nothing was done.' -ForegroundColor Yellow
  exit 1
}
function Get-Sha256([string]$file) {
  $stream = [IO.File]::OpenRead($file)
  try { return [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($stream)).Replace('-', '') } finally { $stream.Dispose() }
}
function Test-Under([string]$path, [string]$parent) { return ($path.TrimEnd('\') + '\').StartsWith($parent.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase) }

# 1. The assets are the approved ones.
$assets = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets'
foreach ($f in $files) {
  $source = Join-Path $assets $f.asset
  if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { Stop-Refused ("A file is missing from the skill package: {0}" -f $f.asset) }
  if ((Get-Sha256 $source) -ne $f.sha) { Stop-Refused ("A file in the skill package differs from the approved version: {0}" -f $f.asset) }
}

# 2. The target path.
if (-not $Target.Trim()) { Stop-Refused 'No folder was given. Run with -Target and a full path.' }
if ($Target -notmatch '^[A-Za-z]:\\') { Stop-Refused ("A full path starting with a drive letter is needed, for example C:\folder. Got: {0}" -f $Target) }
if ($Target.IndexOfAny([char[]]'*?"<>|') -ge 0) { Stop-Refused ("The path has a character Windows does not allow in a folder name: {0}" -f $Target) }
$full = [IO.Path]::GetFullPath($Target)
if ($full.Length -gt 3) { $full = $full.TrimEnd('\') }

$forbidden = @()
if ($env:LOCALAPPDATA) { $forbidden += (Join-Path $env:LOCALAPPDATA 'Claude-Data'); $forbidden += (Join-Path $env:LOCALAPPDATA 'AnthropicClaude') }
if ($env:APPDATA) { $forbidden += (Join-Path $env:APPDATA 'Claude') }
if ($env:USERPROFILE) { $forbidden += (Join-Path $env:USERPROFILE '.claude') }
if ($env:CLAUDE_CONFIG_DIR) { $forbidden += [IO.Path]::GetFullPath($env:CLAUDE_CONFIG_DIR) }
foreach ($bad in $forbidden) {
  if (Test-Under $full $bad) { Stop-Refused ("Cannot install inside the Claude data folders: {0}" -f $bad) }
}
if ($env:LOCALAPPDATA) {
  $packages = (Join-Path $env:LOCALAPPDATA 'Packages') + '\Claude_'
  if ($full.StartsWith($packages, [StringComparison]::OrdinalIgnoreCase)) { Stop-Refused ("Cannot install inside the Claude data folders: {0}*" -f $packages) }
}
# A junction or link on the way could lead into one of those folders.
$walk = $full
while ($walk) {
  $item = Get-Item -LiteralPath $walk -Force -ErrorAction SilentlyContinue
  if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { Stop-Refused ("The path has a link to another folder (junction or symlink): {0}. Choose a regular folder." -f $walk) }
  $walk = Split-Path -Parent $walk
}

# 3. What is already there.
$exists = Test-Path -LiteralPath $full
if ($exists -and -not (Test-Path -LiteralPath $full -PathType Container)) { Stop-Refused ("This path is a file, not a folder: {0}" -f $full) }
$different = @()
$unrelated = @()
$present = @{}
if ($exists) {
  foreach ($entry in @(Get-ChildItem -LiteralPath $full -Force)) {
    if ($entry.Name -ieq 'logs' -and $entry.PSIsContainer) { continue }
    $match = @($files | Where-Object { $_.name -ieq $entry.Name })
    if ($match.Count -eq 0) { $unrelated += $entry.Name; continue }
    if ($entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -or (Get-Sha256 $entry.FullName) -ne $match[0].sha) { $different += $entry.Name }
    else { $present[$match[0].name] = $true }
  }
}
if ($different.Count -gt 0) {
  Write-Host 'These files already exist in the folder with different content, and will not be overwritten:' -ForegroundColor Yellow
  foreach ($n in $different) { Write-Host ("  {0}" -f $n) }
}
if ($unrelated.Count -gt 0) {
  Write-Host ("The folder has other things that do not belong to the tool ({0}), so it will not be installed there. Choose a new or empty folder." -f $unrelated.Count) -ForegroundColor Yellow
  foreach ($n in @($unrelated | Select-Object -First 10)) { Write-Host ("  {0}" -f $n) }
}
if ($different.Count -gt 0 -or $unrelated.Count -gt 0) { Stop-Refused ("The folder: {0}" -f $full) }

$missing = @($files | Where-Object { -not $present.ContainsKey($_.name) })
function Show-Hashes {
  Write-Host 'SHA256 of the four files:'
  foreach ($f in $files) {
    $hash = Get-Sha256 (Join-Path $full $f.name)
    if ($hash -ne $f.sha) { throw ("The file {0} does not match the approved version." -f $f.name) }
    Write-Host ("  {0}  {1}" -f $hash, $f.name)
  }
}

if ($missing.Count -eq 0) {
  Write-Host ("The folder is already ready: {0}" -f $full) -ForegroundColor Green
  Show-Hashes
  Write-Host 'Nothing was changed.'
  exit 0
}
if ($DryRun) {
  Write-Host ("Folder: {0}" -f $full)
  if (-not $exists) { Write-Host 'The folder will be created.' }
  Write-Host ("Files to add ({0}):" -f $missing.Count)
  foreach ($f in $missing) { Write-Host ("  {0}" -f $f.name) }
  Write-Host 'Check only: nothing was created or changed.' -ForegroundColor Green
  exit 0
}

# 4. Create what is missing.
if (-not $exists) { [void][IO.Directory]::CreateDirectory($full) }
foreach ($f in $missing) {
  [IO.File]::Copy((Join-Path $assets $f.asset), (Join-Path $full $f.name), $false)   # $false: never overwrites
  Write-Host ("Added: {0}" -f $f.name)
}
Write-Host ''
Show-Hashes
Write-Host ("The folder is ready: {0}" -f $full) -ForegroundColor Green
Write-Host 'Read Guide.md. To show the sessions: double-click "Show sessions" after closing the app.'
exit 0
