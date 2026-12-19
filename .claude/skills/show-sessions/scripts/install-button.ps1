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
  Write-Host ("משהו השתבש וההתקנה נעצרה: {0}" -f $_.Exception.Message) -ForegroundColor Red
  Write-Host 'שום קובץ קיים לא נדרס ולא נמחק. אפשר להריץ שוב כדי לבדוק מה חסר.'
  exit 3
}

# asset name, name in the target folder, approved SHA256
$files = @(
  @{ asset = 'show-sessions.ps1'; name = 'show-sessions.ps1'; sha = '3D8F2F9100443B7528FC5F08152C0592B7B945868F966F07CB680FADF081D419' }
  @{ asset = 'show.cmd';          name = 'הצג שיחות.cmd';     sha = '9B7CCF9A0318B30D5F1D15B3EF549036B3BA0464B9E3EF9D6ABC1BF5062A0E1D' }
  @{ asset = 'undo.cmd';          name = 'בטל הצגה.cmd';      sha = '095D9404A27BECB8ADD37DCDF67DDDD67D2B5612873CE70A43E269171EC716A6' }
  @{ asset = 'guide.md';          name = 'מדריך.md';          sha = '1C5F3F0E61EBD4A9B1D63E17A2BB90A2112A8D0E9E22069048A8288C2F8D2549' }
)

function Stop-Refused([string]$why) {
  Write-Host $why -ForegroundColor Yellow
  Write-Host 'לא נעשה כלום.' -ForegroundColor Yellow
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
  if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { Stop-Refused ("חסר קובץ בחבילת הסקיל: {0}" -f $f.asset) }
  if ((Get-Sha256 $source) -ne $f.sha) { Stop-Refused ("קובץ בחבילת הסקיל שונה מהגרסה שאושרה: {0}" -f $f.asset) }
}

# 2. The target path.
if (-not $Target.Trim()) { Stop-Refused 'לא ניתנה תיקייה. מריצים עם -Target ונתיב מלא.' }
if ($Target -notmatch '^[A-Za-z]:\\') { Stop-Refused ("צריך נתיב מלא שמתחיל באות כונן, למשל C:\folder. התקבל: {0}" -f $Target) }
if ($Target.IndexOfAny([char[]]'*?"<>|') -ge 0) { Stop-Refused ("בנתיב יש תו ש-Windows לא מאפשר בשם תיקייה: {0}" -f $Target) }
$full = [IO.Path]::GetFullPath($Target)
if ($full.Length -gt 3) { $full = $full.TrimEnd('\') }

$forbidden = @()
if ($env:LOCALAPPDATA) { $forbidden += (Join-Path $env:LOCALAPPDATA 'Claude-Data'); $forbidden += (Join-Path $env:LOCALAPPDATA 'AnthropicClaude') }
if ($env:APPDATA) { $forbidden += (Join-Path $env:APPDATA 'Claude') }
if ($env:USERPROFILE) { $forbidden += (Join-Path $env:USERPROFILE '.claude') }
if ($env:CLAUDE_CONFIG_DIR) { $forbidden += [IO.Path]::GetFullPath($env:CLAUDE_CONFIG_DIR) }
foreach ($bad in $forbidden) {
  if (Test-Under $full $bad) { Stop-Refused ("אי אפשר להתקין בתוך תיקיות הנתונים של Claude: {0}" -f $bad) }
}
if ($env:LOCALAPPDATA) {
  $packages = (Join-Path $env:LOCALAPPDATA 'Packages') + '\Claude_'
  if ($full.StartsWith($packages, [StringComparison]::OrdinalIgnoreCase)) { Stop-Refused ("אי אפשר להתקין בתוך תיקיות הנתונים של Claude: {0}*" -f $packages) }
}
# A junction or link on the way could lead into one of those folders.
$walk = $full
while ($walk) {
  $item = Get-Item -LiteralPath $walk -Force -ErrorAction SilentlyContinue
  if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { Stop-Refused ("בנתיב יש קישור לתיקייה אחרת (junction או symlink): {0}. בוחרים תיקייה רגילה." -f $walk) }
  $walk = Split-Path -Parent $walk
}

# 3. What is already there.
$exists = Test-Path -LiteralPath $full
if ($exists -and -not (Test-Path -LiteralPath $full -PathType Container)) { Stop-Refused ("בנתיב הזה יש קובץ ולא תיקייה: {0}" -f $full) }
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
  Write-Host 'הקבצים האלה כבר קיימים בתיקייה עם תוכן שונה, ולא יידרסו:' -ForegroundColor Yellow
  foreach ($n in $different) { Write-Host ("  {0}" -f $n) }
}
if ($unrelated.Count -gt 0) {
  Write-Host ("בתיקייה יש דברים אחרים שלא שייכים לכלי ({0}), ולכן לא מתקינים בה. בוחרים תיקייה חדשה או ריקה." -f $unrelated.Count) -ForegroundColor Yellow
  foreach ($n in @($unrelated | Select-Object -First 10)) { Write-Host ("  {0}" -f $n) }
}
if ($different.Count -gt 0 -or $unrelated.Count -gt 0) { Stop-Refused ("התיקייה: {0}" -f $full) }

$missing = @($files | Where-Object { -not $present.ContainsKey($_.name) })
function Show-Hashes {
  Write-Host 'SHA256 של ארבעת הקבצים:'
  foreach ($f in $files) {
    $hash = Get-Sha256 (Join-Path $full $f.name)
    if ($hash -ne $f.sha) { throw ("הקובץ {0} לא זהה לגרסה שאושרה." -f $f.name) }
    Write-Host ("  {0}  {1}" -f $hash, $f.name)
  }
}

if ($missing.Count -eq 0) {
  Write-Host ("התיקייה כבר מוכנה: {0}" -f $full) -ForegroundColor Green
  Show-Hashes
  Write-Host 'לא שונה כלום.'
  exit 0
}
if ($DryRun) {
  Write-Host ("תיקייה: {0}" -f $full)
  if (-not $exists) { Write-Host 'התיקייה תיווצר.' }
  Write-Host ("קבצים שיתווספו ({0}):" -f $missing.Count)
  foreach ($f in $missing) { Write-Host ("  {0}" -f $f.name) }
  Write-Host 'בדיקה בלבד: לא נוצר ולא שונה כלום.' -ForegroundColor Green
  exit 0
}

# 4. Create what is missing.
if (-not $exists) { [void][IO.Directory]::CreateDirectory($full) }
foreach ($f in $missing) {
  [IO.File]::Copy((Join-Path $assets $f.asset), (Join-Path $full $f.name), $false)   # $false: never overwrites
  Write-Host ("נוסף: {0}" -f $f.name)
}
Write-Host ''
Show-Hashes
Write-Host ("התיקייה מוכנה: {0}" -f $full) -ForegroundColor Green
Write-Host 'קוראים את מדריך.md. ההצגה עצמה: לחיצה כפולה על "הצג שיחות", אחרי שסוגרים את האפליקציה.'
exit 0
