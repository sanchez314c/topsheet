@echo off
REM TopSheet - Run from source on Windows
REM Launches the Electron app in development mode with proper port management

REM ── Port Configuration ──
set DEV_SERVER_PORT=55391
set ELECTRON_DEBUG_PORT=55725
set ELECTRON_INSPECT_PORT=58160

echo === TopSheet Launch Protocol (Windows) ===
echo DEV_SERVER_PORT: %DEV_SERVER_PORT%
echo ELECTRON_DEBUG_PORT: %ELECTRON_DEBUG_PORT%
echo ELECTRON_INSPECT_PORT: %ELECTRON_INSPECT_PORT%
echo.

REM ── Kill zombie processes ──
echo Scanning for zombie processes...
taskkill /F /IM electron.exe >nul 2>&1
if %errorlevel%==0 echo Killed zombie Electron processes

REM Kill processes on configured ports
for %%p in (%DEV_SERVER_PORT% %ELECTRON_DEBUG_PORT% %ELECTRON_INSPECT_PORT%) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| find "%%p" ^| find "LISTENING"') do (
        taskkill /F /PID %%a >nul 2>&1
        if not errorlevel 1 echo Killed process on port %%p
    )
)

timeout /t 1 /nobreak >nul
echo Cleanup complete
echo.

REM ── Check dependencies ──
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed
    echo Download from: https://nodejs.org/
    exit /b 1
)

where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: npm is not installed
    exit /b 1
)

echo Node version:
node --version
echo npm version:
npm --version
echo.

REM ── Install dependencies if needed ──
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        exit /b 1
    )
) else (
    echo Dependencies already installed
)

echo.
echo Launching TopSheet...
echo Press Ctrl+C to stop
echo.

REM Export port for Vite
set VITE_PORT=%DEV_SERVER_PORT%

REM Run the app
npm run electron:dev
