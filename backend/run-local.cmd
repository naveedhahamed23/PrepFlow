@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-local.ps1"
if errorlevel 1 (
    echo.
    echo PrepFlow backend did not start. Read the error above.
    pause
)
