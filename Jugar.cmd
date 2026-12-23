@echo off
cd /d "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo SCP Survivor necesita Node.js para iniciar el servidor local.
  pause
  exit /b 1
)
node.exe tools\serve-local.js --play
if errorlevel 1 pause
