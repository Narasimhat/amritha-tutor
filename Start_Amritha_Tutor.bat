@echo off
setlocal
cd /d "%~dp0"

echo ==================================================
echo   Amritha's Adaptive Learning Studio (Localhost)
echo ==================================================

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed yet.
  echo Please install Node.js LTS from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo First-time setup: installing packages...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check your internet connection and retry.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo Building app for fast offline launch...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] npm run build failed.
    pause
    exit /b 1
  )
)

echo Starting local server on http://127.0.0.1:4173 ...
start "" "http://127.0.0.1:4173"
call npm run preview
endlocal
