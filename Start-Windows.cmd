@echo off
setlocal
cd /d "%~dp0"
set NEXT_TELEMETRY_DISABLED=1
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 24 with npm and reopen this launcher.
 pause
 exit /b 1
)
if not exist "node_modules\.bin\next.cmd" (
 call npm run install:offline || goto failed
)
call npm run admin || goto failed
call npm run build || goto failed
echo Open http://localhost:3000 and http://localhost:3000/admin
call npm start -- -H 127.0.0.1
goto end
:failed
echo Setup failed. See README.md for manual installation.
:end
pause
