@echo off
cd /d "%~dp0"
call npm.cmd ci
if errorlevel 1 goto failed
call npm.cmd run setup
if errorlevel 1 goto failed
call npm.cmd run dev
goto end
:failed
echo Setup failed. Read the error above. Keep Docker Desktop running.
pause
:end
