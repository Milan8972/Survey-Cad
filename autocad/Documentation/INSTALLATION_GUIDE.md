# SurveyPro CAD 2025 — Installation & Build Guide

## Prerequisites
- Windows 10/11 (64-bit)
- AutoCAD 2025
- .NET 8.0 SDK (for building the C# plugin DLL)

## 1. Build the AutoCAD 2025 Plugin DLL
```powershell
set ACAD2025_DIR=C:\Program Files\Autodesk\AutoCAD 2025
dotnet build SurveyPro.sln -c Release
```
Compiled output: `SurveyPro\bin\Release\net8.0-windows\SurveyPro.CAD2025.dll`

## 2. Load the DLL in AutoCAD 2025
1. Launch AutoCAD 2025.
2. Run `NETLOAD`.
3. Select `SurveyPro.CAD2025.dll`.
4. Confirm security trust prompt if requested.

## 3. Generate & Load the Native CUIX Ribbon
1. Run command `SPBUILDCUIX` once inside AutoCAD 2025.
   This invokes `Autodesk.AutoCAD.Customization.CustomizationSection` and creates `%APPDATA%\SurveyProCAD2025\SurveyPro.cuix`.
2. Run `CUILOAD`, browse to that `.cuix` file, and click **Load**.
3. The **SurveyPro** ribbon tab appears immediately with panels: SURVEY, CLIPBOARD, GIS, ROAD.

## 4. Load the AutoLISP Modules
1. Run `APPLOAD`.
2. Load `Lisp\SurveyPro_Loader.lsp`.
3. Optionally add it to the **Startup Suite** for automatic loading.

## 5. Run Automated Verification Tests
```powershell
dotnet test Testing\SurveyPro.Tests.csproj
```

## Troubleshooting
- **Clipboard STA Exception**: Ensure commands run from AutoCAD's main UI thread (standard `[CommandMethod]`).
- **Datum Warning on KMZ Export**: Confirm your drawing truly uses WGS84 before exporting; otherwise apply an explicit datum transformation first.
