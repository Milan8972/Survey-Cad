<#
.SYNOPSIS
    SurveyPro CAD 2025 — Complete Auto-Replace Installer for AutoCAD 2025.
.DESCRIPTION
    Deploys SurveyPro.CAD2025.dll, SurveyPro.cuix, SurveyPro.mnl, SurveyPro_Loader.lsp,
    and companion AutoLISP modules into both %APPDATA%\SurveyProCAD2025 and the Autodesk
    ApplicationPlugins .bundle directory for automatic loading in AutoCAD 2025 (R25.0).
    Backs up existing user configuration, registers TRUSTEDPATHS & Support Search Paths,
    logs every action, and records SHA-256 checksums in install-manifest.json.
.PARAMETER InstallDir
    Custom mirror directory (default: %APPDATA%\SurveyProCAD2025).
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
$BundleDir      = Join-Path $env:APPDATA "Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle"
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
Write-Log "Installed bundle manifest: $BundleDir\PackageContents.xml" "OK"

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
    $acadBase = "HKCU:\Software\Autodesk\AutoCAD\R25.0"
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
