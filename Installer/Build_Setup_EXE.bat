@echo off
setlocal enabledelayedexpansion
title Build SurveyPro CAD 2025 Release EXE

set "APP_VERSION=%~1"
if "%APP_VERSION%"=="" set "APP_VERSION=1.0.0"

set "ISCC=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if not exist "%ISCC%" set "ISCC=C:\Program Files\Inno Setup 6\ISCC.exe"

if not exist "%ISCC%" (
    echo [ERROR] Inno Setup 6 (ISCC.exe) not found.
    echo Install from https://jrsoftware.org/isinfo.php or run via GitHub Actions.
    echo To install immediately without compiling an EXE, run Install_SurveyPro.bat.
    exit /b 1
)

if not exist "%~dp0Output" mkdir "%~dp0Output"

echo Compiling SurveyPro CAD 2025 v%APP_VERSION% ...
"%ISCC%" /DAppVersion=%APP_VERSION% "%~dp0SurveyPro_Setup.iss"
if errorlevel 1 (
    echo [ERROR] Inno Setup compilation failed.
    exit /b 1
)

set "EXE_PATH=%~dp0Output\SurveyPro-CAD-2025-Setup-%APP_VERSION%-win-x64.exe"
if exist "%EXE_PATH%" (
    echo Generating SHA-256 checksum...
    certutil -hashfile "%EXE_PATH%" SHA256 > "%~dp0Output\SHA256SUMS.txt"
    echo.
    echo [SUCCESS] Built: %EXE_PATH%
    echo [SUCCESS] Checksum: %~dp0Output\SHA256SUMS.txt
)
exit /b 0
