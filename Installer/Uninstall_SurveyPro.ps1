[CmdletBinding()]
param([switch]$RemoveConfig)

$ErrorActionPreference = "SilentlyContinue"
$InstallDir = Join-Path $env:APPDATA "SurveyProCAD2025"
$BundleDir  = Join-Path $env:APPDATA "Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle"
$BundleContents = Join-Path $BundleDir "Contents"

function Remove-RegistryPathEntry {
    param([string]$RegPath, [string]$ValueName, [string]$Entry)
    if (-not (Test-Path $RegPath)) { return }
    $current = (Get-ItemProperty -Path $RegPath -Name $ValueName -ErrorAction SilentlyContinue).$ValueName
    if ([string]::IsNullOrWhiteSpace($current)) { return }
    $filtered = @($current -split ';' | Where-Object { $_.Trim() -ne "" -and $_.Trim().ToLower() -ne $Entry.Trim().ToLower() })
    Set-ItemProperty -Path $RegPath -Name $ValueName -Value ($filtered -join ';')
}

$acadBase = "HKCU:\Software\Autodesk\AutoCAD\R25.0"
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
