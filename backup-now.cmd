@echo off
rem Double-click to make one backup now. Backups also run by themselves every day.
cd /d "%~dp0"
docker compose exec -T backup backup now
if errorlevel 1 echo The backup did not work. Is Docker Desktop running?
if not "%1"=="quiet" pause
