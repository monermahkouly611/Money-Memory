@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0show-sessions.ps1" -Undo %*
pause
