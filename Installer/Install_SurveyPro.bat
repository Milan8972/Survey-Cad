@echo off
setlocal
title SurveyPro CAD 2025 - Auto-Replace Installer

set "PS_EXE=powershell.exe"
where pwsh.exe >nul 2>&1 && set "PS_EXE=pwsh.exe"

"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install_SurveyPro.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if not "%EXIT_CODE%"=="0" (
    echo [FAILED] Installer exited with code %EXIT_CODE%.
) else (
    echo [SUCCESS] SurveyPro CAD 2025 deployed to AutoCAD 2025.
)

if "%~1"=="-Silent" exit /b %EXIT_CODE%
pause
exit /b %EXIT_CODE%
