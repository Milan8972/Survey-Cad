import JSZip from 'jszip';
import { generateSurveyProCuix } from './cuixGenerator';

/**
 * Generates an Autodesk ApplicationPlugins PackageContents.xml bundle manifest.
 * Placing SurveyProCAD2025.bundle under %APPDATA%\Autodesk\ApplicationPlugins\
 * makes AutoCAD 2025 auto-load the CUIX Ribbon, MenuBar, MNL, LISP, and DLL automatically.
 */
export function buildPackageContentsXml(version = '1.0.0'): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<ApplicationPackage
  SchemaVersion="1.0"
  AutodeskProduct="AutoCAD"
  ProductType="Application"
  Name="SurveyPro CAD 2025"
  AppVersion="${version}"
  Description="Professional Survey and Road Engineering Automation Suite for AutoCAD 2025"
  Author="SurveyPro Engineering"
  ProductCode="{B83E9120-2025-4C10-9F01-88E0B1A12025}"
  UpgradeCode="{B83E9120-2025-4C10-9F01-88E0B1A19999}">
  <CompanyDetails Name="SurveyPro Engineering" />
  <Components Description="AutoCAD 2025 UI, MNL, AutoLISP Loader &amp; .NET 8 Plugin">
    <RuntimeRequirements OS="Win64" Platform="AutoCAD*" SeriesMin="R25.0" SeriesMax="R25.9" />
    <ComponentEntry
      AppName="SurveyPro CUIX Ribbon &amp; MenuBar"
      Version="${version}"
      ModuleName="./Contents/SurveyPro.cuix"
      AppDescription="Partial CUIX customization (auto-loads SurveyPro.mnl and click-to-run LISP tools)"
      LoadOnAutoCADStartup="True" />
    <ComponentEntry
      AppName="SurveyPro AutoLISP Loader"
      Version="${version}"
      ModuleName="./Contents/SurveyPro_Loader.lsp"
      AppDescription="Combined AutoLISP bootstrap loader for SurveyPro CAD 2025"
      LoadOnAutoCADStartup="True"
      PerDocument="True" />
    <ComponentEntry
      AppName="SurveyPro AutoTools LISP"
      Version="${version}"
      ModuleName="./Contents/SurveyPro_AutoTools.lsp"
      AppDescription="Click-to-run LISP survey &amp; road tools (command line optional)"
      LoadOnAutoCADStartup="True"
      PerDocument="True" />
    <ComponentEntry
      AppName="SurveyPro .NET 8 Plugin"
      Version="${version}"
      ModuleName="./Contents/SurveyPro.CAD2025.dll"
      AppDescription="Clipboard, WGS84/UTM KMZ Export, PENZD I/O &amp; Road Earthwork Engine"
      LoadOnAutoCADStartup="True" />
  </Components>
</ApplicationPackage>`;
}

/**
 * Generates a production-grade Inno Setup 6 (.iss) script for GitHub Releases.
 * Supports overriding version from CI: ISCC.exe /DAppVersion=1.2.3 SurveyPro_Setup.iss
 */
export function buildInnoSetupScript(): string {
  return `; ============================================================================
; SurveyPro CAD 2025 — Production Inno Setup 6 Configuration (GitHub Release)
; Build locally:  Build_Setup_EXE.bat 1.0.0
; Build in CI:    ISCC.exe /DAppVersion=1.0.0 SurveyPro_Setup.iss
; Output:         Output\\SurveyPro-CAD-2025-Setup-<version>-win-x64.exe
;
; Deploys:
;   - %APPDATA%\\Autodesk\\ApplicationPlugins\\SurveyProCAD2025.bundle\\
;   - %APPDATA%\\SurveyProCAD2025\\ (mirror + config backup + install log)
;   - AutoCAD 2025 (R25.0) HKCU TRUSTEDPATHS & Support Path registration
;   - Clean uninstaller removing bundle & registry entries safely
; ============================================================================

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif

#define MyAppName "SurveyPro CAD 2025"
#define MyAppPublisher "SurveyPro Engineering"
#define MyAppURL "https://github.com/your-org/surveypro-cad-2025"
#define BundleDir "{userappdata}\\Autodesk\\ApplicationPlugins\\SurveyProCAD2025.bundle"
#define BundleContents "{userappdata}\\Autodesk\\ApplicationPlugins\\SurveyProCAD2025.bundle\\Contents"

[Setup]
AppId={{B83E9120-2025-4C10-9F01-88E0B1A12025}
AppName={#MyAppName}
AppVersion={#AppVersion}
AppVerName={#MyAppName} {#AppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}/issues
AppUpdatesURL={#MyAppURL}/releases
VersionInfoVersion={#AppVersion}.0
VersionInfoProductName={#MyAppName}
DefaultDirName={userappdata}\\SurveyProCAD2025
DefaultGroupName={#MyAppName}
OutputDir=Output
OutputBaseFilename=SurveyPro-CAD-2025-Setup-{#AppVersion}-win-x64
Compression=lzma2/ultra64
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest
DisableProgramGroupPage=yes
CloseApplications=yes
WizardStyle=modern
UninstallDisplayName={#MyAppName} {#AppVersion}
; Optional: place an .ico file next to this .iss and uncomment below
; SetupIconFile=SurveyPro.ico

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Files]
; 1. AutoCAD 2025 ApplicationPlugins .bundle (auto-loads on startup)
Source: "Payload\\PackageContents.xml"; DestDir: "{#BundleDir}"; Flags: ignoreversion
Source: "Payload\\SurveyPro.cuix"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\\SurveyPro.mnl"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\\SurveyPro_Loader.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\\SurveyPro_AutoTools.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion
Source: "Payload\\SurveyPro.CAD2025.dll"; DestDir: "{#BundleContents}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\\sp_*.lsp"; DestDir: "{#BundleContents}"; Flags: ignoreversion skipifsourcedoesntexist

; 2. Mirror copy in %APPDATA%\\SurveyProCAD2025 for direct CUILOAD/NETLOAD/APPLOAD
Source: "Payload\\SurveyPro.cuix"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\\SurveyPro.mnl"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\\SurveyPro_Loader.lsp"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\\SurveyPro_AutoTools.lsp"; DestDir: "{app}"; Flags: ignoreversion
Source: "Payload\\SurveyPro.CAD2025.dll"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\\sp_*.lsp"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "Payload\\surveypro.config.json"; DestDir: "{app}"; Flags: onlyifdoesntexist

[Icons]
Name: "{group}\\Open SurveyPro Folder"; Filename: "{app}"
Name: "{group}\\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"

[Code]
const
  AcadR25Key = 'Software\\Autodesk\\AutoCAD\\R25.0';

function IsAutoCadRunning(): Boolean;
var
  WMILocator, WMIService, Processes: Variant;
begin
  Result := False;
  try
    WMILocator := CreateOleObject('WbemScripting.SWbemLocator');
    WMIService := WMILocator.ConnectServer('', 'root\\cimv2');
    Processes := WMIService.ExecQuery('SELECT Name FROM Win32_Process WHERE Name="acad.exe"');
    Result := (Processes.Count > 0);
  except
    Result := False;
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
  if IsAutoCadRunning() then
  begin
    if MsgBox(
      'AutoCAD 2025 (acad.exe) appears to be running.' + #13#10 +
      'Please close AutoCAD before continuing so DLL and CUIX files can be replaced cleanly.' + #13#10#13#10 +
      'Continue anyway?',
      mbConfirmation, MB_YESNO) = IDNO then
      Result := False;
  end;
end;

procedure AppendToDelimitedVar(const RootKey: Integer; const SubKey, ValueName, EntryToAdd: string);
var
  CurrentVal: string;
begin
  CurrentVal := '';
  RegQueryStringValue(RootKey, SubKey, ValueName, CurrentVal);
  if Pos(LowerCase(EntryToAdd), LowerCase(CurrentVal)) = 0 then
  begin
    if (CurrentVal <> '') and (Copy(CurrentVal, Length(CurrentVal), 1) <> ';') then
      CurrentVal := CurrentVal + ';';
    CurrentVal := CurrentVal + EntryToAdd;
    RegWriteStringValue(RootKey, SubKey, ValueName, CurrentVal);
  end;
end;

procedure RemoveFromDelimitedVar(const RootKey: Integer; const SubKey, ValueName, EntryToRemove: string);
var
  CurrentVal, Token, ResultVal: string;
  P: Integer;
begin
  if not RegQueryStringValue(RootKey, SubKey, ValueName, CurrentVal) then Exit;
  ResultVal := '';
  while CurrentVal <> '' do
  begin
    P := Pos(';', CurrentVal);
    if P > 0 then
    begin
      Token := Copy(CurrentVal, 1, P - 1);
      Delete(CurrentVal, 1, P);
    end
    else
    begin
      Token := CurrentVal;
      CurrentVal := '';
    end;
    if (Trim(Token) <> '') and (LowerCase(Trim(Token)) <> LowerCase(Trim(EntryToRemove))) then
    begin
      if ResultVal <> '' then ResultVal := ResultVal + ';';
      ResultVal := ResultVal + Trim(Token);
    end;
  end;
  RegWriteStringValue(RootKey, SubKey, ValueName, ResultVal);
end;

procedure UpdateAutoCadTrustedPaths(const AddMode: Boolean);
var
  SubKeys, Profiles: TArrayOfString;
  I, J: Integer;
  VarsKey, GeneralKey, AppPath, BundlePath: string;
begin
  AppPath := ExpandConstant('{app}');
  BundlePath := ExpandConstant('{#BundleContents}');

  if not RegGetSubkeyNames(HKCU, AcadR25Key, SubKeys) then Exit;
  for I := 0 to GetArrayLength(SubKeys) - 1 do
  begin
    if RegGetSubkeyNames(HKCU, AcadR25Key + '\\' + SubKeys[I] + '\\Profiles', Profiles) then
    begin
      for J := 0 to GetArrayLength(Profiles) - 1 do
      begin
        VarsKey := AcadR25Key + '\\' + SubKeys[I] + '\\Profiles\\' + Profiles[J] + '\\Variables';
        GeneralKey := AcadR25Key + '\\' + SubKeys[I] + '\\Profiles\\' + Profiles[J] + '\\General';
        if AddMode then
        begin
          AppendToDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', AppPath);
          AppendToDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', BundlePath);
          AppendToDelimitedVar(HKCU, GeneralKey, 'ACAD', AppPath);
          AppendToDelimitedVar(HKCU, GeneralKey, 'ACAD', BundlePath);
        end
        else
        begin
          RemoveFromDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', AppPath);
          RemoveFromDelimitedVar(HKCU, VarsKey, 'TRUSTEDPATHS', BundlePath);
          RemoveFromDelimitedVar(HKCU, GeneralKey, 'ACAD', AppPath);
          RemoveFromDelimitedVar(HKCU, GeneralKey, 'ACAD', BundlePath);
        end;
      end;
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  CfgFile, BackupFile: string;
begin
  if CurStep = ssInstall then
  begin
    CfgFile := ExpandConstant('{app}\\surveypro.config.json');
    if FileExists(CfgFile) then
    begin
      BackupFile := ExpandConstant('{app}\\surveypro.config.backup.json');
      FileCopy(CfgFile, BackupFile, False);
    end;
  end
  else if CurStep = ssPostInstall then
  begin
    UpdateAutoCadTrustedPaths(True);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usPostUninstall then
  begin
    UpdateAutoCadTrustedPaths(False);
  end;
end;

[UninstallDelete]
Type: filesandordirs; Name: "{#BundleDir}"
`;
}

/**
 * Generates Build_Setup_EXE.bat which compiles SurveyPro_Setup.iss into a
 * GitHub Release EXE and emits SHA256SUMS.txt automatically.
 */
export function buildCompileExeBat(): string {
  return `@echo off
setlocal enabledelayedexpansion
title Build SurveyPro CAD 2025 Release EXE

set "APP_VERSION=%~1"
if "%APP_VERSION%"=="" set "APP_VERSION=1.0.0"

set "ISCC=C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe"
if not exist "%ISCC%" set "ISCC=C:\\Program Files\\Inno Setup 6\\ISCC.exe"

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

set "EXE_PATH=%~dp0Output\\SurveyPro-CAD-2025-Setup-%APP_VERSION%-win-x64.exe"
if exist "%EXE_PATH%" (
    echo Generating SHA-256 checksum...
    certutil -hashfile "%EXE_PATH%" SHA256 > "%~dp0Output\\SHA256SUMS.txt"
    echo.
    echo [SUCCESS] Built: %EXE_PATH%
    echo [SUCCESS] Checksum: %~dp0Output\\SHA256SUMS.txt
)
exit /b 0
`;
}

/**
 * Complete, production-grade PowerShell installer & auto-replacer.
 * Supports -Version, -InstallDir, -Silent, and -SkipRegistryFlags.
 * Writes install.log and SHA-256 install-manifest.json for auditability.
 */
export function buildInstallPowerShell(): string {
  return `<#
.SYNOPSIS
    SurveyPro CAD 2025 — Complete Auto-Replace Installer for AutoCAD 2025.
.DESCRIPTION
    Deploys SurveyPro.CAD2025.dll, SurveyPro.cuix, SurveyPro.mnl, SurveyPro_Loader.lsp,
    and companion AutoLISP modules into both %APPDATA%\\SurveyProCAD2025 and the Autodesk
    ApplicationPlugins .bundle directory for automatic loading in AutoCAD 2025 (R25.0).
    Backs up existing user configuration, registers TRUSTEDPATHS & Support Search Paths,
    logs every action, and records SHA-256 checksums in install-manifest.json.
.PARAMETER InstallDir
    Custom mirror directory (default: %APPDATA%\\SurveyProCAD2025).
.PARAMETER Silent
    Non-interactive mode for CI/enterprise rollout (fails cleanly if AutoCAD is open).
.PARAMETER SkipRegistry
    Skip writing TRUSTEDPATHS / ACAD support paths to HKCU.
#>
[CmdletBinding()]
param(
    [string]$InstallDir = (Join-Path $env:APPDATA "SurveyProCAD2025"),
    [switch]$Silent,
    [switch]$SkipRegistry,
    [string]$Version = "1.0.0"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ScriptDir      = Split-Path -Parent $MyInvocation.MyCommand.Path
$PayloadDir     = Join-Path $ScriptDir "Payload"
$BundleDir      = Join-Path $env:APPDATA "Autodesk\\ApplicationPlugins\\SurveyProCAD2025.bundle"
$BundleContents = Join-Path $BundleDir "Contents"
$LogFile        = Join-Path $InstallDir "install.log"

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $line = "[{0}] [{1}] {2}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Level, $Message
    $color = switch ($Level) {
        "OK"    { "Green" }
        "WARN"  { "Yellow" }
        "ERROR" { "Red" }
        default { "Cyan" }
    }
    Write-Host $line -ForegroundColor $color
    if (Test-Path (Split-Path $LogFile -Parent)) {
        Add-Content -Path $LogFile -Value $line -Encoding UTF8
    }
}

function Add-RegistryPathEntry {
    param([string]$RegPath, [string]$ValueName, [string]$Entry)
    if (-not (Test-Path $RegPath)) { New-Item -Path $RegPath -Force | Out-Null }
    $current = (Get-ItemProperty -Path $RegPath -Name $ValueName -ErrorAction SilentlyContinue).$ValueName
    if ([string]::IsNullOrWhiteSpace($current)) { $current = "" }
    $parts = @($current -split ';' | Where-Object { $_.Trim() -ne "" })
    if ($parts -notcontains $Entry) {
        $parts += $Entry
        Set-ItemProperty -Path $RegPath -Name $ValueName -Value ($parts -join ';')
        return $true
    }
    return $false
}

# Validate payload exists
if (-not (Test-Path $PayloadDir)) {
    Write-Host "[ERROR] Payload folder not found: $PayloadDir" -ForegroundColor Red
    exit 2
}

# Ensure AutoCAD is closed before replacing locked DLL/CUIX files
$acadProc = Get-Process -Name "acad" -ErrorAction SilentlyContinue
if ($acadProc) {
    if ($Silent) {
        Write-Host "[ERROR] AutoCAD (acad.exe) is running. Close AutoCAD before silent install." -ForegroundColor Red
        exit 1
    }
    Write-Host "[WARN] AutoCAD (acad.exe) is currently running." -ForegroundColor Yellow
    $ans = Read-Host "Close AutoCAD first for safe DLL/CUIX replacement. Continue anyway? (y/N)"
    if ($ans -notin @("y", "Y", "yes", "YES")) { exit 1 }
}

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
New-Item -ItemType Directory -Force -Path $BundleContents | Out-Null
Write-Log "Starting SurveyPro CAD 2025 v$Version deployment..." "INFO"

# Backup existing user config
$cfgDest = Join-Path $InstallDir "surveypro.config.json"
if (Test-Path $cfgDest) {
    $stamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $backup = Join-Path $InstallDir "surveypro.config.$stamp.bak"
    Copy-Item -Path $cfgDest -Destination $backup -Force
    Write-Log "Backed up existing configuration to $backup" "INFO"
}

# Deploy PackageContents.xml
$manifestSrc = Join-Path $PayloadDir "PackageContents.xml"
if (-not (Test-Path $manifestSrc)) {
    Write-Log "Missing required manifest: PackageContents.xml" "ERROR"
    exit 2
}
Copy-Item -Path $manifestSrc -Destination (Join-Path $BundleDir "PackageContents.xml") -Force
Write-Log "Installed bundle manifest: $BundleDir\\PackageContents.xml" "OK"

# Replace all core DLL, CUIX, MNL, and AutoLISP files
$deployed = @()
$patterns = @(
    "SurveyPro.cuix",
    "SurveyPro.mnl",
    "SurveyPro_Loader.lsp",
    "SurveyPro_AutoTools.lsp",
    "SurveyPro.CAD2025.dll",
    "sp_*.lsp"
)

foreach ($pattern in $patterns) {
    $items = Get-ChildItem -Path $PayloadDir -Filter $pattern -File -ErrorAction SilentlyContinue
    foreach ($item in $items) {
        $dstMirror = Join-Path $InstallDir $item.Name
        $dstBundle = Join-Path $BundleContents $item.Name
        Copy-Item -Path $item.FullName -Destination $dstMirror -Force
        Copy-Item -Path $item.FullName -Destination $dstBundle -Force
        $hash = (Get-FileHash -Path $dstBundle -Algorithm SHA256).Hash
        $deployed += [PSCustomObject]@{
            File   = $item.Name
            Bytes  = $item.Length
            SHA256 = $hash
        }
        Write-Log "Deployed $($item.Name) ($($item.Length) bytes)" "OK"
    }
}

# Preserve existing user config on upgrade; install default if absent
$cfgSrc = Join-Path $PayloadDir "surveypro.config.json"
if ((Test-Path $cfgSrc) -and (-not (Test-Path $cfgDest))) {
    Copy-Item -Path $cfgSrc -Destination $cfgDest -Force
    Write-Log "Created default configuration: $cfgDest" "OK"
}

# Write SHA-256 install manifest
$manifestJson = [PSCustomObject]@{
    Product     = "SurveyPro CAD 2025"
    Version     = $Version
    InstalledAt = (Get-Date -Format "o")
    InstallDir  = $InstallDir
    BundleDir   = $BundleDir
    Files       = $deployed
} | ConvertTo-Json -Depth 5
Set-Content -Path (Join-Path $InstallDir "install-manifest.json") -Value $manifestJson -Encoding UTF8

# Register TRUSTEDPATHS & ACAD Support Path for AutoCAD 2025 (R25.0)
if (-not $SkipRegistry) {
    $acadBase = "HKCU:\\Software\\Autodesk\\AutoCAD\\R25.0"
    if (Test-Path $acadBase) {
        Get-ChildItem -Path $acadBase | ForEach-Object {
            $profilesDir = Join-Path $_.PSPath "Profiles"
            if (Test-Path $profilesDir) {
                Get-ChildItem -Path $profilesDir | ForEach-Object {
                    $varsKey    = Join-Path $_.PSPath "Variables"
                    $generalKey = Join-Path $_.PSPath "General"
                    $t1 = Add-RegistryPathEntry $varsKey    "TRUSTEDPATHS" $InstallDir
                    $t2 = Add-RegistryPathEntry $varsKey    "TRUSTEDPATHS" $BundleContents
                    $s1 = Add-RegistryPathEntry $generalKey "ACAD"         $InstallDir
                    $s2 = Add-RegistryPathEntry $generalKey "ACAD"         $BundleContents
                    if ($t1 -or $t2 -or $s1 -or $s2) {
                        Write-Log "Updated AutoCAD profile registry ($($_.PSChildName))" "OK"
                    }
                }
            }
        }
    } else {
        Write-Log "AutoCAD 2025 registry key (R25.0) not found yet; .bundle will autoload on first launch." "WARN"
    }
}

Write-Log "SurveyPro CAD 2025 installation finished cleanly." "OK"
Write-Host ""
Write-Host "Launch AutoCAD 2025 -> Ribbon tab 'SurveyPro', MenuBar (MENUBAR=1), LISP & DLL load automatically." -ForegroundColor Cyan
exit 0
`;
}

/**
 * Clean PowerShell Uninstaller removing bundle, program binaries, and registry paths safely.
 */
export function buildUninstallPowerShell(): string {
  return `[CmdletBinding()]
param([switch]$RemoveConfig)

$ErrorActionPreference = "SilentlyContinue"
$InstallDir = Join-Path $env:APPDATA "SurveyProCAD2025"
$BundleDir  = Join-Path $env:APPDATA "Autodesk\\ApplicationPlugins\\SurveyProCAD2025.bundle"
$BundleContents = Join-Path $BundleDir "Contents"

function Remove-RegistryPathEntry {
    param([string]$RegPath, [string]$ValueName, [string]$Entry)
    if (-not (Test-Path $RegPath)) { return }
    $current = (Get-ItemProperty -Path $RegPath -Name $ValueName -ErrorAction SilentlyContinue).$ValueName
    if ([string]::IsNullOrWhiteSpace($current)) { return }
    $filtered = @($current -split ';' | Where-Object { $_.Trim() -ne "" -and $_.Trim().ToLower() -ne $Entry.Trim().ToLower() })
    Set-ItemProperty -Path $RegPath -Name $ValueName -Value ($filtered -join ';')
}

$acadBase = "HKCU:\\Software\\Autodesk\\AutoCAD\\R25.0"
if (Test-Path $acadBase) {
    Get-ChildItem -Path $acadBase | ForEach-Object {
        $profilesDir = Join-Path $_.PSPath "Profiles"
        if (Test-Path $profilesDir) {
            Get-ChildItem -Path $profilesDir | ForEach-Object {
                Remove-RegistryPathEntry (Join-Path $_.PSPath "Variables") "TRUSTEDPATHS" $InstallDir
                Remove-RegistryPathEntry (Join-Path $_.PSPath "Variables") "TRUSTEDPATHS" $BundleContents
                Remove-RegistryPathEntry (Join-Path $_.PSPath "General")   "ACAD"         $InstallDir
                Remove-RegistryPathEntry (Join-Path $_.PSPath "General")   "ACAD"         $BundleContents
            }
        }
    }
}

if (Test-Path $BundleDir) { Remove-Item -Path $BundleDir -Recurse -Force }
foreach ($f in @("SurveyPro.cuix","SurveyPro.mnl","SurveyPro_Loader.lsp","SurveyPro_AutoTools.lsp","SurveyPro.CAD2025.dll","install-manifest.json")) {
    $p = Join-Path $InstallDir $f
    if (Test-Path $p) { Remove-Item -Path $p -Force }
}
Get-ChildItem -Path $InstallDir -Filter "sp_*.lsp" -File | Remove-Item -Force

if ($RemoveConfig -and (Test-Path $InstallDir)) {
    Remove-Item -Path $InstallDir -Recurse -Force
}

Write-Host "[DONE] SurveyPro CAD 2025 uninstalled cleanly." -ForegroundColor Green
`;
}

export function buildInstallBat(): string {
  return `@echo off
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
`;
}

export function buildUninstallBat(): string {
  return `@echo off
setlocal
title SurveyPro CAD 2025 - Uninstaller

set "PS_EXE=powershell.exe"
where pwsh.exe >nul 2>&1 && set "PS_EXE=pwsh.exe"

"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Uninstall_SurveyPro.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"
echo.
pause
exit /b %EXIT_CODE%
`;
}

/**
 * GitHub Actions workflow (.github/workflows/release.yml) that automatically builds
 * the Inno Setup .EXE, creates the portable ZIP, computes SHA256SUMS.txt, and
 * publishes them to GitHub Releases whenever a v*.*.* tag is pushed.
 */
export function buildGitHubReleaseWorkflow(): string {
  return `name: Release SurveyPro CAD 2025

on:
  push:
    tags:
      - 'v*.*.*'
  workflow_dispatch:
    inputs:
      version:
        description: 'Release version (e.g. 1.0.0)'
        required: true
        default: '1.0.0'

permissions:
  contents: write

jobs:
  build-windows-release:
    runs-on: windows-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Resolve release version
        id: ver
        shell: pwsh
        run: |
          if ("\${{ github.event_name }}" -eq "workflow_dispatch") {
            $v = "\${{ github.event.inputs.version }}"
          } else {
            $v = "\${{ github.ref_name }}".TrimStart('v')
          }
          "version=$v" | Out-File -FilePath $env:GITHUB_OUTPUT -Append
          Write-Host "Release Version: $v"

      - name: Setup .NET 8 SDK
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: '8.0.x'

      - name: Install Inno Setup 6
        shell: pwsh
        run: choco install innosetup --no-progress -y

      - name: Stage Payload (DLL if built, CUIX, MNL, AutoLISP, Config)
        shell: pwsh
        run: |
          $payload = "Installer\\Payload"
          New-Item -ItemType Directory -Force -Path $payload | Out-Null
          if (Test-Path "SurveyPro\\bin\\Release\\net8.0-windows\\SurveyPro.CAD2025.dll") {
            Copy-Item "SurveyPro\\bin\\Release\\net8.0-windows\\SurveyPro.CAD2025.dll" $payload -Force
          }
          foreach ($f in @("SurveyPro.cuix","SurveyPro.mnl","SurveyPro_AutoTools.lsp")) {
            if (Test-Path "SurveyPro\\UI\\$f") { Copy-Item "SurveyPro\\UI\\$f" $payload -Force }
          }
          if (Test-Path "Lisp") {
            Get-ChildItem "Lisp" -Filter "*.lsp" | Copy-Item -Destination $payload -Force
          }
          if (Test-Path "Config\\surveypro.config.json") {
            Copy-Item "Config\\surveypro.config.json" $payload -Force
          }

      - name: Compile Inno Setup EXE Installer
        shell: cmd
        run: |
          "C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe" /DAppVersion=\${{ steps.ver.outputs.version }} Installer\\SurveyPro_Setup.iss

      - name: Create Portable Auto-Replace ZIP
        shell: pwsh
        run: |
          $v = "\${{ steps.ver.outputs.version }}"
          Compress-Archive -Path "Installer\\*" -DestinationPath "Installer\\Output\\SurveyPro-CAD-2025-Portable-$v-win-x64.zip" -Force

      - name: Generate SHA256SUMS.txt
        shell: pwsh
        run: |
          Get-ChildItem "Installer\\Output" -File | ForEach-Object {
            $h = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
            "$h  $($_.Name)"
          } | Set-Content -Path "Installer\\Output\\SHA256SUMS.txt" -Encoding UTF8

      - name: Publish GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          files: |
            Installer/Output/*.exe
            Installer/Output/*.zip
            Installer/Output/SHA256SUMS.txt
          generate_release_notes: true
`;
}

/**
 * Generates a standalone C# .NET 8 single-file EXE installer project.
 */
export function buildCSharpInstallerProject(): string {
  return `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <PublishSingleFile>true</PublishSingleFile>
    <SelfContained>true</SelfContained>
    <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
    <AssemblyName>SurveyPro_CAD_2025_Installer</AssemblyName>
  </PropertyGroup>
  <ItemGroup>
    <EmbeddedResource Include="..\\Payload\\**" LinkBase="Payload" />
  </ItemGroup>
</Project>`;
}

export function buildCSharpInstallerProgram(): string {
  return `using System.Reflection;

string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
string installDir = Path.Combine(appData, "SurveyProCAD2025");
string bundleDir = Path.Combine(appData, "Autodesk", "ApplicationPlugins", "SurveyProCAD2025.bundle");
string bundleContents = Path.Combine(bundleDir, "Contents");

Directory.CreateDirectory(installDir);
Directory.CreateDirectory(bundleContents);

var asm = Assembly.GetExecutingAssembly();
foreach (string resName in asm.GetManifestResourceNames())
{
    int idx = resName.IndexOf(".Payload.", StringComparison.Ordinal);
    if (idx < 0) continue;
    string fileName = resName[(idx + ".Payload.".Length)..];

    using Stream? stream = asm.GetManifestResourceStream(resName);
    if (stream == null) continue;

    string target = fileName == "PackageContents.xml"
        ? Path.Combine(bundleDir, fileName)
        : Path.Combine(bundleContents, fileName);

    string mirror = Path.Combine(installDir, fileName);
    if (fileName == "surveypro.config.json" && File.Exists(mirror))
    {
        File.Copy(mirror, Path.Combine(installDir, $"surveypro.config.{DateTime.Now:yyyyMMdd_HHmmss}.bak"), true);
    }
    else
    {
        using var fs1 = File.Create(target);
        stream.CopyTo(fs1);
        stream.Position = 0;
        using var fs2 = File.Create(mirror);
        stream.CopyTo(fs2);
        Console.WriteLine($"[INSTALLED] {fileName}");
    }
}

Console.WriteLine("\\nSurveyPro CAD 2025 installed successfully! Restart AutoCAD 2025.");
Console.WriteLine("Press any key to exit...");
Console.ReadKey();
`;
}

const STANDALONE_LOADER_LISP = `;;; SurveyPro CAD 2025 - Combined AutoLISP Loader (SurveyPro_Loader.lsp)
(vl-load-com)

(setq *surveypro-root*
  (cond
    ((findfile "SurveyPro_Loader.lsp") (vl-filename-directory (findfile "SurveyPro_Loader.lsp")))
    ((findfile "SurveyPro.cuix") (vl-filename-directory (findfile "SurveyPro.cuix")))
    (T (getvar "DWGPREFIX"))))

(defun sp:safe-load (fname / full)
  (setq full (strcat *surveypro-root* "\\\\" fname))
  (if (findfile full)
    (progn (load full) (princ (strcat "\\n[SurveyPro] Loaded " fname)))
    (if (findfile fname) (load (findfile fname)))))

(sp:safe-load "SurveyPro_AutoTools.lsp")
(sp:safe-load "sp_en.lsp")
(sp:safe-load "sp_area.lsp")
(sp:safe-load "sp_text.lsp")
(sp:safe-load "sp_chainage.lsp")
(princ "\\n[SurveyPro CAD 2025] LISP loader ready.")
(princ)
`;

export async function generateInstallerPackageZip(
  menuGroupName = 'SURVEYPRO2025',
  version = '1.0.0'
): Promise<{ blob: Blob; sizeBytes: number; fileList: string[] }> {
  const cuix = await generateSurveyProCuix(menuGroupName);
  const zip = new JSZip();
  const root = zip.folder('SurveyPro_Installer_2025')!;
  const installer = root.folder('Installer')!;
  const payload = installer.folder('Payload')!;
  const csProj = installer.folder('DotNetExeSource')!;
  const workflows = root.folder('.github')!.folder('workflows')!;

  // Payload files (auto-replaced on install)
  payload.file('PackageContents.xml', buildPackageContentsXml(version));
  payload.file('SurveyPro.cuix', await cuix.blob.arrayBuffer());
  payload.file('SurveyPro.mnl', cuix.mnlContent);
  payload.file('SurveyPro_Loader.lsp', STANDALONE_LOADER_LISP);
  payload.file('SurveyPro_AutoTools.lsp', cuix.autoToolsLisp);
  payload.file(
    'surveypro.config.json',
    JSON.stringify(
      {
        UtmZone: 45,
        Hemisphere: 'N',
        Datum: 'WGS84',
        Units: 'Meters',
        DefaultOrder: 'PENZD',
        UseWcs: true,
        PointLayer: 'SP-POINTS',
        TextLayer: 'SP-TEXT',
        RoadLayer: 'SP-ROAD',
        RowLayer: 'SP-ROW',
      },
      null,
      2
    )
  );

  // PowerShell + Batch Installer & Uninstaller
  installer.file('Install_SurveyPro.bat', buildInstallBat());
  installer.file('Install_SurveyPro.ps1', buildInstallPowerShell());
  installer.file('Uninstall_SurveyPro.bat', buildUninstallBat());
  installer.file('Uninstall_SurveyPro.ps1', buildUninstallPowerShell());

  // Inno Setup .iss + EXE compiler script
  installer.file('SurveyPro_Setup.iss', buildInnoSetupScript());
  installer.file('Build_Setup_EXE.bat', buildCompileExeBat());

  // GitHub Actions automated release workflow
  workflows.file('release.yml', buildGitHubReleaseWorkflow());

  // C# .NET 8 single-file EXE source alternative
  csProj.file('SurveyProInstaller.csproj', buildCSharpInstallerProject());
  csProj.file('Program.cs', buildCSharpInstallerProgram());

  root.file(
    'README_GITHUB_RELEASE.md',
    `# SurveyPro CAD 2025 — GitHub Release Installer Package (v${version})

## Included Files
- \`Installer/Install_SurveyPro.bat\` + \`Install_SurveyPro.ps1\`: One-click PowerShell/Batch installer with AutoCAD detection, config backup, SHA-256 manifest, \`.bundle\` auto-load deployment, and \`TRUSTEDPATHS\` / \`ACAD\` registry registration.
- \`Installer/Uninstall_SurveyPro.bat\` + \`Uninstall_SurveyPro.ps1\`: Clean uninstaller removing the bundle and registry entries safely.
- \`Installer/SurveyPro_Setup.iss\` + \`Build_Setup_EXE.bat\`: Production Inno Setup 6 script compiling into \`SurveyPro-CAD-2025-Setup-${version}-win-x64.exe\` with \`SHA256SUMS.txt\`.
- \`Installer/Payload/\`: \`PackageContents.xml\`, \`SurveyPro.cuix\`, \`SurveyPro.mnl\`, \`SurveyPro_Loader.lsp\`, \`SurveyPro_AutoTools.lsp\`, and \`surveypro.config.json\`. (Drop compiled \`SurveyPro.CAD2025.dll\` here before building the EXE.)
- \`.github/workflows/release.yml\`: Automated GitHub Actions workflow triggered on \`v*.*.*\` tags to compile the EXE, create the portable ZIP, generate \`SHA256SUMS.txt\`, and publish the GitHub Release.
`
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const fileList = Object.keys(zip.files)
    .filter((k) => !zip.files[k].dir)
    .sort();
  return { blob, sizeBytes: blob.size, fileList };
}
