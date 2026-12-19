# הצג שיחות: copies the session records of ONE other Claude account folder into ONE existing account folder of the
# Claude desktop app (the account that is signed in now), so they show in its sidebar after the app is opened again.
# Session titles are shown on screen only, to recognise a folder. They are never written to a log.
# UNSUPPORTED: this relies on internal behaviour of the app. It was seen working once, on 1.12.2026. An app update
# may stop it from working.
# Copy only: never creates an account folder, never edits or overwrites a file, never touches
# claude_desktop_config.json, never closes the app. Refuses to run while the app is open.
# The source folder is only read. Of the conversations themselves only the file names are looked at.
#   show-sessions.ps1                 (double-click "הצג שיחות.cmd")
#   show-sessions.ps1 -Undo           (double-click "בטל הצגה.cmd") undo the newest log in logs\ beside this script
#                                     that still has a file it can remove; running it again steps back
#   show-sessions.ps1 -Undo -LogFile <log>   undo one specific log of this script
#   show-sessions.ps1 -DryRun         only show what would happen (also with -Undo)
#   -TargetRoot <a claude-code-sessions folder>, -ProjectsRoot <a projects folder>: for testing only. Both work
#   only when -TargetRoot is a test tree: outside the app's data folders, with no junction on the way, and holding
#   the file FAKE-RECORDS-TREE.marker. Only for such a tree the "app is open" check is off.
[CmdletBinding(PositionalBinding = $false)]
param(
  [switch]$DryRun,
  [switch]$Undo,
  [string]$LogFile = '',
  [string]$TargetRoot = '',
  [string]$ProjectsRoot = ''
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
trap {
  Write-Host ("משהו השתבש והסקריפט נעצר: {0}" -f $_.Exception.Message) -ForegroundColor Red
  exit 3
}
$toolName = 'show-sessions'
$markerName = 'FAKE-RECORDS-TREE.marker'
$leafPattern = '^local_[A-Za-z0-9-]+\.json$'
$logDir = Join-Path $PSScriptRoot 'logs'

function Resolve-Full([string]$path) {
  $p = [IO.Path]::GetFullPath($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($path))
  if ($p.Length -gt 3) { $p = $p.TrimEnd('\') }
  return $p
}
function Test-Under([string]$path, [string]$parent) { return ($path + '\').StartsWith($parent.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase) }
# \\?\ because paths can be longer than 260 characters.
function Get-Sha256([string]$file) {
  $stream = [IO.File]::OpenRead('\\?\' + $file)
  try { return [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($stream)).Replace('-', '') } finally { $stream.Dispose() }
}
function Read-Json([string]$file) { return ([IO.File]::ReadAllText('\\?\' + $file, [Text.Encoding]::UTF8) | ConvertFrom-Json) }
function Write-Json([string]$file, $value) { [IO.File]::WriteAllText($file, ($value | ConvertTo-Json -Depth 5), (New-Object Text.UTF8Encoding $false)) }

# True only for a test tree. $dirs: the target root and every folder in it that will be touched.
function Test-FakeTree([string]$root, [string[]]$dirs) {
  foreach ($real in @((Join-Path $env:LOCALAPPDATA 'Claude-Data'), (Join-Path $env:APPDATA 'Claude'), (Join-Path $env:LOCALAPPDATA 'Packages'), (Join-Path $env:LOCALAPPDATA 'AnthropicClaude'))) {
    foreach ($d in (@($root) + @($dirs))) { if (Test-Under $d $real) { return $false } }
  }
  if (-not (Test-Path -LiteralPath (Join-Path $root $markerName))) { return $false }
  foreach ($d in (@($root) + @($dirs))) {
    $walk = $d
    while ($walk) {
      $item = Get-Item -LiteralPath $walk -Force -ErrorAction SilentlyContinue
      if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
      $walk = Split-Path -Parent $walk
    }
  }
  return $true
}

# The desktop app's processes. The command-line Claude Code is also called claude.exe, so the path decides:
# the app has resources\app.asar next to its exe (store install ...\WindowsApps\Claude_*\app\Claude.exe, or a
# regular install). Known command-line locations are ignored. Anything else counts as the app, to be safe.
function Get-AppProcesses {
  $mySession = (Get-Process -Id $PID).SessionId
  $list = @()
  foreach ($p in @(Get-Process -Name claude -ErrorAction SilentlyContinue)) {
    $path = $null
    try { $path = $p.Path } catch { }
    if (-not $path) {
      # Another Windows user's process cannot be read, and it does not use this user's files.
      if ($p.SessionId -eq $mySession) { $list += [pscustomobject]@{ id = $p.Id; path = '(נתיב לא קריא)' } }
      continue
    }
    $isApp = $path -match '\\WindowsApps\\Claude_[^\\]+\\app\\claude\.exe$' -or
             $path -match '\\AnthropicClaude\\' -or
             (Test-Path -LiteralPath (Join-Path (Split-Path -Parent $path) 'resources\app.asar') -ErrorAction SilentlyContinue)
    $isCli = $path -match '\\claude-code\\|\\\.local\\bin\\|\\\.local\\share\\claude\\|\\node_modules\\'
    if ($isApp -or -not $isCli) { $list += [pscustomobject]@{ id = $p.Id; path = $path } }
  }
  return @($list)
}
function Show-AppState($running) {
  if ($running.Count -eq 0) { Write-Host 'אפליקציית Claude סגורה.'; return }
  Write-Host ("אפליקציית Claude פתוחה ({0} תהליכים):" -f $running.Count) -ForegroundColor Yellow
  $running | Group-Object path | ForEach-Object { Write-Host ("  {0} x {1}" -f $_.Count, $_.Name) }
}
function Assert-AppClosed([bool]$enforce) {
  if (-not $enforce) { return }
  $running = @(Get-AppProcesses)
  if ($running.Count -gt 0) {
    Show-AppState $running
    Write-Host 'לא נעשה כלום. כשאף session לא עובד, סוגרים את האפליקציה (גם מהמגש ליד השעון) ומריצים שוב. הסקריפט לא סוגר אותה בעצמו.' -ForegroundColor Red
    exit 2
  }
}
function Read-Answer([string]$question) { Write-Host $question; return ([string](Read-Host)).Trim() }

Write-Host 'שימו לב: זו התנהגות פנימית של האפליקציה שאינה נתמכת רשמית (unsupported). היא נראתה עובדת פעם אחת, ב-1.12.2026, ועדכון של האפליקציה יכול לבטל אותה.' -ForegroundColor Yellow

# ---------------------------------------------------------------- Undo
# A log of this script, checked. .problem says why it cannot be used.
function Read-UndoLog([string]$path) {
  $info = [pscustomobject]@{ path = $path; problem = ''; log = $null; targetDir = ''; root = ''; entries = @(); mine = @{} }
  try { $log = Read-Json $path } catch { $info.problem = 'קובץ הרישום לא קריא.'; return $info }
  if ($log.tool -cne $toolName -or -not $log.targetDir -or -not $log.targetRoot) { $info.problem = 'זה לא קובץ רישום של "הצג שיחות".'; return $info }
  $info.log = $log
  $info.targetDir = Resolve-Full $log.targetDir
  $info.root = Resolve-Full $log.targetRoot
  if ((Split-Path -Parent (Split-Path -Parent $info.targetDir)) -ine $info.root) { $info.problem = 'קובץ הרישום לא תקין: תיקיית היעד לא נמצאת בתוך תיקיית הרשומות.'; return $info }
  $info.entries = @(@($log.files) | Where-Object { $_ })
  foreach ($e in $info.entries) { if ([string]$e.name -notmatch $leafPattern) { $info.problem = "קובץ הרישום לא תקין: $($e.name)."; return $info } }
  # The only files this run may have created: those marked copied, and the FIRST one not marked. Files are copied one
  # at a time in log order and the log is saved after each, so a run that was cut off between a copy and that save
  # leaves exactly that one unmarked. The ones after it were never tried.
  $first = $true
  foreach ($e in $info.entries) {
    if ($e.copied -eq $true) { $info.mine[[string]$e.name] = $true }
    elseif ($first) { $info.mine[[string]$e.name] = $true; $first = $false }
  }
  return $info
}
# 'remove' (this run's, there and byte-identical), 'changed', 'notmine' (there, but never copied by this run) or 'missing'.
function Get-EntryState($info, $e) {
  $file = Join-Path $info.targetDir $e.name
  if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { return 'missing' }
  if (-not $info.mine.ContainsKey([string]$e.name)) { return 'notmine' }
  if ((Get-Sha256 $file) -ne $e.sha256) { return 'changed' }
  return 'remove'
}

if ($Undo) {
  if ($TargetRoot -ne '' -or $ProjectsRoot -ne '') { Write-Host 'בביטול אין להשתמש ב-TargetRoot או ב-ProjectsRoot. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
  $info = $null
  if ($LogFile -ne '') {
    $logPath = Resolve-Full $LogFile
    if (-not (Test-Path -LiteralPath $logPath)) { Write-Host "לא נמצא קובץ הרישום: $logPath" -ForegroundColor Yellow; exit 1 }
    $info = Read-UndoLog $logPath
    if ($info.problem) { Write-Host ("{0} לא נעשה כלום." -f $info.problem) -ForegroundColor Yellow; exit 1 }
  }
  else {
    # The newest log that still has something to remove.
    $logs = @(Get-ChildItem -LiteralPath $logDir -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^show-sessions-\d{8}-\d{6}-\d{3}\.json$' } | Sort-Object Name -Descending)
    foreach ($l in $logs) {
      $candidate = Read-UndoLog $l.FullName
      if ($candidate.problem) { Write-Host ("מדלג על {0}: {1}" -f $l.Name, $candidate.problem) -ForegroundColor Yellow; continue }
      if (@($candidate.entries | Where-Object { (Get-EntryState $candidate $_) -eq 'remove' }).Count -gt 0) { $info = $candidate; break }
    }
    if (-not $info) { Write-Host 'לא נשאר מה לבטל: אין אף רישום עם קובץ שאפשר להסיר. לא נעשה כלום.' -ForegroundColor Yellow; exit 0 }
  }
  $targetDir = $info.targetDir

  $enforce = -not (Test-FakeTree $info.root @($targetDir))
  if (-not $enforce) { Write-Host 'מצב בדיקה (עץ מדומה): בדיקת "האפליקציה פתוחה" כבויה.' }
  if ($DryRun) { Show-AppState @(Get-AppProcesses); if ($enforce) { Write-Host '(ביטול אמיתי מסרב לרוץ כל עוד האפליקציה פתוחה)' } }
  else { Assert-AppClosed $enforce }

  $remove = @(); $changed = 0; $missing = 0; $notMine = 0
  Write-Host ''
  Write-Host ("רישום: {0}" -f $info.path)
  Write-Host ("ההצגה מתאריך: {0}" -f ([string]$info.log.at).Replace('T', ' '))
  Write-Host ("תיקיית היעד שלה: {0}" -f $targetDir)
  foreach ($e in $info.entries) {
    $state = Get-EntryState $info $e
    if ($state -eq 'missing') { $missing++; Write-Host ("  לא קיים שם: {0}" -f $e.name) }
    elseif ($state -eq 'changed') { $changed++; Write-Host ("  השתנה מאז ההעתקה, יישאר: {0}" -f $e.name) -ForegroundColor Yellow }
    elseif ($state -eq 'notmine') { $notMine++; Write-Host ("  לא הועתק בהרצה ההיא, יישאר: {0}" -f $e.name) -ForegroundColor Yellow }
    else { $remove += $e; Write-Host ("  יוסר: {0}" -f $e.name) }
  }
  Write-Host ("להסרה: {0} | יישארו כי השתנו: {1} | לא קיימים שם: {2}" -f $remove.Count, $changed, $missing)
  if ($notMine -gt 0) { Write-Host ("יישארו כי לא הועתקו בהרצה ההיא: {0}" -f $notMine) }
  if ($DryRun) { Write-Host 'בדיקה בלבד: לא הוסר ולא שונה כלום.' -ForegroundColor Green; exit 0 }
  if ($remove.Count -eq 0) { Write-Host 'אין מה להסיר. לא נעשה כלום.' -ForegroundColor Yellow; exit 0 }

  $answer = Read-Answer ("להסיר {0} רשומות מהתיקייה הזו? כתבו כן" -f $remove.Count)
  if ($answer -cne 'כן') { Write-Host 'לא נכתב כן. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
  Assert-AppClosed $enforce   # it may have been opened while the question waited

  $removed = 0
  foreach ($e in $remove) {
    $state = Get-EntryState $info $e
    if ($state -eq 'missing') { $missing++; continue }
    if ($state -eq 'changed') { $changed++; continue }
    if ($state -ne 'remove') { continue }
    Remove-Item -LiteralPath (Join-Path $targetDir $e.name)
    $removed++
  }
  Write-Host ''
  Write-Host ("הוסרו: {0} | נשארו כי השתנו: {1} | לא היו שם: {2}" -f $removed, $changed, $missing) -ForegroundColor Green
  Write-Host 'לביטול של הצגה קודמת יותר, אם הייתה, מריצים שוב את הביטול.'
  exit 0
}

# ---------------------------------------------------------------- Show
if ($LogFile -ne '') { Write-Host 'LogFile שייך רק לביטול. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
if ($ProjectsRoot -ne '' -and $TargetRoot -eq '') { Write-Host 'ProjectsRoot מיועד לבדיקות בלבד ועובד רק עם עץ מדומה. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }

# The account folders that already exist (account\organization).
$roots = @()
if ($TargetRoot -ne '') { $roots = @(Resolve-Full $TargetRoot) }
else {
  $dataDirs = @(Get-ChildItem -LiteralPath (Join-Path $env:LOCALAPPDATA 'Claude-Data') -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  $dataDirs += (Join-Path $env:APPDATA 'Claude')
  $dataDirs += @(Get-ChildItem -Path (Join-Path $env:LOCALAPPDATA 'Packages\Claude_*\LocalCache\Roaming\Claude') -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  $roots = @($dataDirs | ForEach-Object { Join-Path $_ 'claude-code-sessions' } | Where-Object { Test-Path -LiteralPath $_ })
}
$folders = @()
foreach ($root in $roots) {
  foreach ($acc in @(Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue)) {
    foreach ($org in @(Get-ChildItem -LiteralPath $acc.FullName -Directory)) {
      $files = @(Get-ChildItem -LiteralPath $org.FullName -File -Force)
      $folders += [pscustomobject]@{
        root = $root; account = $acc.Name; org = $org.Name; path = $org.FullName; accountPath = $acc.FullName
        files = @($files | Where-Object { $_.Name -match $leafPattern })
        markers = @($files | Where-Object { $_.Name -like 'deleted_*' } | ForEach-Object { $_.Name.Substring(8) })
        records = @(); activity = [double]0
      }
    }
  }
}

$testTree = $false
if ($TargetRoot -ne '') {
  $dirs = @($folders | ForEach-Object { $_.path })
  $testTree = Test-FakeTree $roots[0] $dirs
  if ($testTree -and $ProjectsRoot -ne '') { $ProjectsRoot = Resolve-Full $ProjectsRoot }
  if (-not $testTree) { Write-Host 'TargetRoot ו-ProjectsRoot מיועדים לבדיקות בלבד ועובדים רק עם עץ מדומה. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
}
$enforce = -not $testTree

# Which conversations exist for this Windows user (file names only).
$projects = Join-Path $env:USERPROFILE '.claude\projects'
if ($ProjectsRoot -ne '') { $projects = $ProjectsRoot }
$transcripts = @{}
Get-ChildItem -LiteralPath $projects -Directory -ErrorAction SilentlyContinue | ForEach-Object {
  Get-ChildItem -LiteralPath $_.FullName -Filter '*.jsonl' -File | ForEach-Object { $transcripts[$_.BaseName] = $true }
}

# The records of every folder that has any, read once. A folder's activity is its newest record's lastActivityAt.
foreach ($folder in $folders) {
  $list = @()
  foreach ($f in $folder.files) {
    $entry = [pscustomobject]@{ leaf = $f.Name; source = $f.FullName; written = $f.LastWriteTimeUtc; record = $null; cli = ''; activity = [double]0 }
    try {
      $r = Read-Json $f.FullName
      if ($r.cliSessionId) { $entry.activity = [double]$r.lastActivityAt; $entry.cli = [string]$r.cliSessionId; $entry.record = $r }
    } catch { }
    $list += $entry
    if ($entry.activity -gt $folder.activity) { $folder.activity = $entry.activity }
  }
  $folder.records = @($list)
}
# A folder without records is offered neither as a target nor as a source (its deleted_ markers still count).
$offered = @($folders | Where-Object { $_.files.Count -gt 0 } | Sort-Object -Property @{ Expression = 'activity'; Descending = $true }, @{ Expression = 'path'; Descending = $false })
$hidden = $folders.Count - $offered.Count
$stepOne = 'באפליקציה מתחברים לחשבון החדש, פותחים בלשונית Code session חדש אחד עם הודעה ראשונה שקל לזהות, סוגרים את האפליקציה מהמגש, ומריצים שוב.'
if ($offered.Count -eq 0) {
  Write-Host ("הוסתרו {0} תיקיות בלי אף session." -f $hidden)
  Write-Host ("לא נמצאה אף תיקיית חשבון עם sessions, אז אין לאן להעתיק. לא נעשה כלום. {0}" -f $stepOne) -ForegroundColor Yellow
  exit 1
}

# Titles are for the screen only. One line each, so they cannot disturb the list.
function Get-Title($record) {
  $t = (([string]$record.title) -replace '[\p{C}\p{Zl}\p{Zp}]+', ' ').Trim()
  if (-not $t) { return '(בלי שם)' }
  if ($t.Length -gt 60) { $t = $t.Substring(0, 60) + '...' }
  return $t
}
function Format-When([double]$ms) {
  if ($ms -le 0) { return 'לא ידוע' }
  try { return [DateTimeOffset]::FromUnixTimeMilliseconds([long]$ms).LocalDateTime.ToString('dd.MM.yyyy HH:mm') } catch { return 'לא ידוע' }
}
# One folder: its number, newest activity, and its 3 most recent titles.
function Show-Row([int]$number, [string]$extra) {
  $f = $offered[$number - 1]
  Write-Host ("{0}. פעילות אחרונה: {1} | {2} sessions | חשבון {3} / ארגון {4}{5}" -f $number, (Format-When $f.activity), $f.files.Count, $f.account, $f.org, $extra)
  $recent = @($f.records | Where-Object { $_.record } | Sort-Object -Property @{ Expression = 'activity'; Descending = $true }, @{ Expression = 'written'; Descending = $true } | Select-Object -First 3)
  foreach ($e in $recent) {
    $note = ''
    if ($e.record.isArchived) { $note = '  [בארכיון]' }
    Write-Host ("      • {0}{1}" -f (Get-Title $e.record), $note)
  }
}

$reasonArchived = 'בארכיון (לפי הרשומה העדכנית ביותר)'
$reasonNoTalk = 'אין קובץ שיחה אצל משתמש Windows הזה'
$reasonExists = 'קובץ בשם הזה כבר קיים בתיקיית היעד'
$reasonSameTalk = 'אותה שיחה כבר קיימת ביעד בשם קובץ אחר'
$reasonDeletedHere = 'נמחקה בחשבון היעד (קובץ deleted_)'
$reasonDeletedElsewhere = 'נמחקה בחשבון אחר (קובץ deleted_)'
$reasonUnreadable = 'רשומה לא קריאה או בלי מזהה שיחה (נספר לפי קבצים)'
$allReasons = @($reasonArchived, $reasonNoTalk, $reasonExists, $reasonSameTalk, $reasonDeletedHere, $reasonDeletedElsewhere, $reasonUnreadable)

# What would happen when ONE source folder is copied into the target folder.
function Get-Plan($target, $source) {
  if ($source.path -ieq $target.path) { throw 'מקור ויעד הם אותה תיקייה.' }
  # Conversations already listed in the target, and every deletion marker of every account folder.
  $there = @{}
  foreach ($e in $target.records) { if ($e.cli) { $there[$e.cli] = $true } }
  $deletedHere = @{}
  $deletedElsewhere = @{}
  foreach ($folder in $folders) {
    foreach ($m in $folder.markers) {
      # By account id: the same account can sit under more than one app data folder.
      if ($folder.account -ieq $target.account) { $deletedHere[$m] = $true } else { $deletedElsewhere[$m] = $true }
    }
  }

  $counts = @{}
  foreach ($reason in $allReasons) { $counts[$reason] = 0 }
  $byCli = @{}
  foreach ($e in $source.records) {
    if (-not $e.record) { $counts[$reasonUnreadable]++; continue }
    if (-not $byCli.ContainsKey($e.cli)) { $byCli[$e.cli] = New-Object Collections.ArrayList }
    [void]$byCli[$e.cli].Add($e)
  }
  # One record per conversation: the newest activity decides (also whether it is archived).
  $best = @(foreach ($id in $byCli.Keys) { @($byCli[$id] | Sort-Object -Property @{ Expression = 'activity'; Descending = $true }, @{ Expression = 'written'; Descending = $true })[0] })
  $best = @($best | Sort-Object -Property @{ Expression = 'activity'; Descending = $true }, @{ Expression = 'written'; Descending = $true })

  $copy = @()
  $titlesHere = @()
  $titlesElsewhere = @()
  foreach ($e in $best) {
    $r = $e.record
    $uuid = $e.leaf -replace '^local_', '' -replace '\.json$', ''
    $ids = @($uuid, ('local_' + $uuid), $r.sessionId, ([string]$r.sessionId -replace '^local_', ''), $r.cliSessionId, $r.unarchivedCliSessionId) + @($r.priorCliSessionIds) + @($r.overflowCliSessionIds)
    $why = $null
    if ($r.isArchived) { $why = $reasonArchived }
    elseif (Test-Path -LiteralPath (Join-Path $target.path $e.leaf)) { $why = $reasonExists }
    elseif ($there.ContainsKey($e.cli)) { $why = $reasonSameTalk }
    elseif (@($ids | Where-Object { $_ -and $deletedHere.ContainsKey([string]$_) }).Count -gt 0) { $why = $reasonDeletedHere; $titlesHere += (Get-Title $r) }
    elseif (@($ids | Where-Object { $_ -and $deletedElsewhere.ContainsKey([string]$_) }).Count -gt 0) { $why = $reasonDeletedElsewhere; $titlesElsewhere += (Get-Title $r) }
    elseif (-not $transcripts.ContainsKey($e.cli)) { $why = $reasonNoTalk }
    if ($why) { $counts[$why]++ }
    else { $copy += $e }
  }
  $skipped = 0
  foreach ($reason in $allReasons) { $skipped += $counts[$reason] }
  return [pscustomobject]@{ copy = @($copy); counts = $counts; skipped = $skipped; titlesHere = @($titlesHere); titlesElsewhere = @($titlesElsewhere) }
}
# Everything a person needs before saying yes.
function Show-Summary([int]$targetNumber, [int]$sourceNumber, $plan) {
  Write-Host ''
  Write-Host 'מקור (משם מביאים):'
  Show-Row $sourceNumber ''
  Write-Host 'יעד (לשם מעתיקים):'
  Show-Row $targetNumber ''
  Write-Host ("תיקיית היעד: {0}" -f $offered[$targetNumber - 1].path)
  Write-Host ("להעתקה: {0} | לדילוג: {1}" -f $plan.copy.Count, $plan.skipped)
  foreach ($reason in $allReasons) { Write-Host ("  דילוג, {0}: {1}" -f $reason, $plan.counts[$reason]) }
  if ($plan.titlesHere.Count -gt 0) {
    Write-Host 'לא יועתקו כי נמחקו בחשבון היעד:'
    foreach ($t in $plan.titlesHere) { Write-Host ("      • {0}" -f $t) }
  }
  if ($plan.titlesElsewhere.Count -gt 0) {
    Write-Host 'לא יועתקו כי נמחקו בחשבון אחר:'
    foreach ($t in $plan.titlesElsewhere) { Write-Host ("      • {0}" -f $t) }
  }
}
# The other folders, as possible sources for one target. The first is the suggested one.
function Show-Sources([int]$targetNumber, [int[]]$numbers) {
  Write-Host ''
  Write-Host 'מאיפה להביא (תיקייה אחת בלבד):'
  foreach ($n in $numbers) {
    $count = (Get-Plan $offered[$targetNumber - 1] $offered[$n - 1]).copy.Count
    $extra = " | אפשר להעתיק: $count"
    if ($n -eq $numbers[0]) { $extra += '  <== מוצעת' }
    Show-Row $n $extra
  }
}
function Get-SourceNumbers([int]$targetNumber) { return @(1..$offered.Count | Where-Object { $_ -ne $targetNumber }) }
$noOtherSource = 'אין תיקייה נוספת עם sessions, אז אין מה להעתיק. לא נעשה כלום.'

Write-Host ''
Write-Host 'תיקיות החשבון (לפי הפעילות האחרונה, מהחדשה לישנה):'
for ($n = 1; $n -le $offered.Count; $n++) {
  $mark = ''
  if ($n -eq 1) { $mark = '  <== מוצעת כיעד (הפעילות האחרונה ביותר)' }
  Show-Row $n $mark
}
Write-Host ("הוסתרו {0} תיקיות בלי אף session." -f $hidden)
Write-Host ''
if ($testTree) { Write-Host 'מצב בדיקה (עץ מדומה): בדיקת "האפליקציה פתוחה" כבויה.' }

if ($DryRun) {
  Show-AppState @(Get-AppProcesses)
  if ($enforce) { Write-Host '(העתקה אמיתית מסרבת לרוץ כל עוד האפליקציה פתוחה)' }
  $numbers = @(Get-SourceNumbers 1)
  if ($numbers.Count -eq 0) { Write-Host $noOtherSource -ForegroundColor Yellow; exit 0 }
  Show-Sources 1 $numbers
  Write-Host ''
  Write-Host ("מה היה קורה עם ההצעות (יעד {0}, מקור {1}):" -f 1, $numbers[0])
  Show-Summary 1 $numbers[0] (Get-Plan $offered[0] $offered[$numbers[0] - 1])
  Write-Host ''
  Write-Host 'בדיקה בלבד: לא הועתק ולא שונה כלום.' -ForegroundColor Green
  exit 0
}

if ($offered.Count -eq 1) { Write-Host $noOtherSource -ForegroundColor Yellow; exit 0 }   # nothing to ask

Assert-AppClosed $enforce

Write-Host 'היעד הוא החשבון שאליו נכנסתם עכשיו. מזהים אותו לפי ה-session החדש שפתחתם. בדרך כלל זו התיקייה העליונה.'
$answer = Read-Answer 'מה מספר תיקיית היעד? כתבו מספר'
if ($answer -notmatch '^[0-9]{1,3}$' -or [int]$answer -lt 1 -or [int]$answer -gt $offered.Count) { Write-Host 'לא נבחרה תיקייה. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
$targetNumber = [int]$answer
$numbers = @(Get-SourceNumbers $targetNumber)
Show-Sources $targetNumber $numbers
$answer = Read-Answer ("מאיזו תיקייה להביא? כתבו כן כדי לאשר את המוצעת (מספר {0}), או כתבו מספר של תיקייה אחרת" -f $numbers[0])
if ($answer -ceq 'כן') { $sourceNumber = $numbers[0] }
elseif ($answer -match '^[0-9]{1,3}$' -and [int]$answer -eq $targetNumber) { Write-Host 'המקור והיעד לא יכולים להיות אותה תיקייה. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
elseif ($answer -match '^[0-9]{1,3}$' -and $numbers -contains [int]$answer) { $sourceNumber = [int]$answer }
else { Write-Host 'לא נבחרה תיקיית מקור. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }

$target = $offered[$targetNumber - 1]
$source = $offered[$sourceNumber - 1]
$plan = Get-Plan $target $source
Show-Summary $targetNumber $sourceNumber $plan
if ($plan.copy.Count -eq 0) { Write-Host 'אין מה להעתיק. לא נעשה כלום.' -ForegroundColor Yellow; exit 0 }

$answer = Read-Answer ("להעתיק {0} רשומות מהמקור אל היעד? כתבו כן" -f $plan.copy.Count)
if ($answer -cne 'כן') { Write-Host 'לא נכתב כן. לא נעשה כלום.' -ForegroundColor Yellow; exit 1 }
Assert-AppClosed $enforce   # it may have been opened while the question waited

# The whole planned list, with each source file's hash. It goes into the log before the first copy.
$planned = @(foreach ($e in $plan.copy) { [pscustomobject]@{ name = $e.leaf; sha256 = (Get-Sha256 $e.source); from = $e.source; targetDir = $target.path; copied = $false } })

# Something may have appeared in the target while the question waited. Such a file is not ours and must never get
# into a log, so the whole run stops before anything is written.
$appeared = @($planned | Where-Object { Test-Path -LiteralPath (Join-Path $target.path $_.name) })
if ($appeared.Count -gt 0) {
  foreach ($p in $appeared) { Write-Host ("  הופיע בינתיים בתיקיית היעד: {0}" -f $p.name) -ForegroundColor Yellow }
  Write-Host 'תיקיית היעד השתנתה בזמן שהשאלה חיכתה, ולכן לא נעשה כלום. מריצים שוב.' -ForegroundColor Yellow
  exit 1
}

$stamp = (Get-Date -Format 'yyyyMMdd-HHmmss-fff')
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$listing = Join-Path $logDir ("target-before-$stamp.txt")
$lines = @("target: $($target.path)") + @(Get-ChildItem -LiteralPath $target.path -Force | Sort-Object Name | ForEach-Object { "{0}`t{1}`t{2}" -f $_.Name, $(if ($_.PSIsContainer) { 'folder' } else { $_.Length }), $_.LastWriteTimeUtc.ToString('o') })
[IO.File]::WriteAllLines($listing, [string[]]$lines, (New-Object Text.UTF8Encoding $false))

$newLog = Join-Path $logDir ("show-sessions-$stamp.json")
$startedAt = (Get-Date).ToString('s')
# Written to a temporary file and then swapped in, so the log on disk is always whole.
function Save-Log {
  $temp = $newLog + '.tmp'
  Write-Json $temp ([pscustomobject]@{
    tool = $toolName; at = $startedAt; user = $env:USERNAME
    targetRoot = $target.root; targetDir = $target.path; sourceDir = $source.path; listingBefore = $listing; files = @($planned)
  })
  if ([IO.File]::Exists($newLog)) { [IO.File]::Replace($temp, $newLog, [NullString]::Value) } else { [IO.File]::Move($temp, $newLog) }
}
Save-Log   # the log, with the whole plan, exists before the first copy
$done = 0
foreach ($p in $planned) {
  $dst = Join-Path $target.path $p.name
  try { [IO.File]::Copy('\\?\' + $p.from, '\\?\' + $dst, $false) }   # $false: never overwrites
  catch {
    # The copy failed (for example because a file is already there), so this run did not create it. Here the run knows
    # exactly what it created: the failed entry and the ones never tried leave the log before it stops.
    $planned = @($planned | Where-Object { $_.copied })
    Save-Log
    Write-Host ("ההעתקה נעצרה באמצע. הרישום כולל רק את {0} הרשומות שהועתקו בהרצה הזו." -f $done) -ForegroundColor Yellow
    throw
  }
  $p.copied = $true
  $done++
  $p.sha256 = Get-Sha256 $dst
  Save-Log
}

Write-Host ''
Write-Host ("הועתקו {0} רשומות." -f $done) -ForegroundColor Green
Write-Host ("רישום מדויק של מה שהועתק: {0}" -f $newLog)
Write-Host 'עכשיו פותחים את אפליקציית Claude ובודקים שהשיחות מופיעות.'
Write-Host 'לביטול: סוגרים את האפליקציה ולוחצים פעמיים על "בטל הצגה".'
exit 0
