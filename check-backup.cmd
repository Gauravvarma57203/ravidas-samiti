@echo off
rem Double-click to prove that the newest backup opens. The live website is not touched.
cd /d "%~dp0"
if not exist backup-key.txt (
  echo Put backup-key.txt in this folder first.
  if not "%1"=="quiet" pause
  exit /b 1
)
docker compose exec -T backup backup check < backup-key.txt
if errorlevel 1 echo The check did not pass.
if not "%1"=="quiet" pause
