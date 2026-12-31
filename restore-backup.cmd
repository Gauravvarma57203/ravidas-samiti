@echo off
rem Replaces the website's data with a backup. The present data is kept in a spare database.
rem To choose a file:  restore-backup.cmd samiti-2026-12-22-020000.dump.age
cd /d "%~dp0"
if not exist backup-key.txt (
  echo Put backup-key.txt in this folder first.
  pause
  exit /b 1
)
echo This replaces the data on the website with a backup: %~1
echo With no file name, the newest backup is used.
set SURE=
set /p SURE=Type RESTORE to go on: 
if not "%SURE%"=="RESTORE" exit /b 1
docker compose exec -T backup backup restore %1 < backup-key.txt
if errorlevel 1 (
  echo The restore did not work.
  pause
  exit /b 1
)
docker compose restart web
pause
