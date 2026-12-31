@echo off
rem Double-click to save all contact messages as a file that opens in Excel.
cd /d "%~dp0"
if not exist messages mkdir messages
for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd-HHmmss"') do set STAMP=%%t
docker compose exec -T db psql -q -v ON_ERROR_STOP=1 -U samiti -d samiti < db\export-messages.sql > "messages\messages-%STAMP%.csv"
if errorlevel 1 (
  del "messages\messages-%STAMP%.csv"
  echo Could not read the messages. Is Docker Desktop running?
  pause
  exit /b 1
)
echo Saved: messages\messages-%STAMP%.csv
if not "%1"=="quiet" start "" "messages\messages-%STAMP%.csv"
