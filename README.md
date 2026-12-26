# SurveyPro CAD 2025

Professional Survey & Road Engineering Automation Suite for **AutoCAD 2025** (Windows 10/11 64-bit, Metric, UTM, PENZD) paired with an interactive web engineering workbench.

## Repository Structure

| Path | Description |
| :--- | :--- |
| `src/` | Interactive web workbench (Light / Dark CAD palette, Survey tools, Excel Clipboard, UTM ↔ WGS84 & KMZ, Road L-Section / Cross-Section / Earthwork, CUIX Generator, Test Suite) |
| `autocad/` | Complete **unpacked AutoCAD 2025 source code**: C# .NET 8 plugin (`SurveyPro.sln`), AutoLISP modules (`Lisp/`), `SurveyPro.mnl`, unpacked CUIX XML sources (`UI/cuix_src/`), sample CSVs, xUnit tests, and documentation |
| `Installer/` | One-click PowerShell & Batch installers (`Install_SurveyPro.ps1` / `.bat`), clean uninstaller, Inno Setup 6 script (`SurveyPro_Setup.iss`), `Build_Setup_EXE.bat`, `PackageContents.xml`, and C# single-file EXE source |
| `.github/workflows/release.yml` | Automated GitHub Actions release pipeline — builds `SurveyPro.cuix`, Windows Inno Setup `.exe`, portable source ZIP, web build ZIP, and `SHA256SUMS.txt` |

## Automated GitHub Releases

Every push to **`main`** automatically builds and publishes a new GitHub Release (`v1.0.<run_number>`). You can also push an explicit version tag (or run **Actions → Auto Build & Release SurveyPro CAD 2025 → Run workflow** on GitHub):

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions (`windows-latest`) automatically publishes to **Releases**:
- `SurveyPro-CAD-2025-Setup-<version>-win-x64.exe` — Standalone Windows Inno Setup installer (auto-replaces files, backs up config, deploys AutoCAD 2025 `.bundle`, registers `TRUSTEDPATHS` & `ACAD`).
- `SurveyPro-CAD-2025-Portable-<version>-win-x64.zip` — Zero-build folder with `Install_SurveyPro.bat`, `SurveyPro.cuix`, `SurveyPro.mnl`, `SurveyPro_Loader.lsp`, `SurveyPro_AutoTools.lsp`, and `sp_*.lsp`.
- `SurveyPro-CAD-2025-Source-<version>.zip` — Complete unpacked C# .NET 8, AutoLISP, CUIX XML, samples, xUnit tests, and docs.
- `SurveyPro.cuix` — Standalone AutoCAD 2025 partial CUIX (Ribbon tab + classic Menu Bar).
- `SurveyPro-WebWorkbench-<version>.zip` — Built static web app (`dist/`).
- `SHA256SUMS.txt` — SHA-256 verification checksums for all release assets.

## AutoCAD 2025 Quick Install

### Option 1: Standalone Installer EXE / One-Click Script
1. Close AutoCAD 2025.
2. Run `SurveyPro-CAD-2025-Setup-<version>-win-x64.exe` (or extract the portable ZIP and double-click `Installer/Install_SurveyPro.bat`).
3. Reopen AutoCAD 2025 — the **SurveyPro** Ribbon tab, Menu Bar (`MENUBAR = 1`), and click-to-run LISP tools auto-load from `%APPDATA%\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle\`.

### Option 2: Manual `CUILOAD`
1. Place `SurveyPro.cuix`, `SurveyPro.mnl`, `SurveyPro_Loader.lsp`, and `SurveyPro_AutoTools.lsp` together in one folder.
2. In AutoCAD 2025, run `CUILOAD` → browse to `SurveyPro.cuix` → **Load**.
3. AutoCAD automatically executes `SurveyPro.mnl`, enables `MENUBAR = 1`, and loads all click-to-run LISP commands.

## Note on Compiling the C# `.NET 8` AutoCAD Plugin DLL
AutoCAD's commercial reference assemblies (`accoremgd.dll`, `acdbmgd.dll`, `acmgd.dll`, `AcCui.dll`, `AdWindows.dll`) are not redistributed on GitHub runners. To compile `SurveyPro.CAD2025.dll` locally on Windows with AutoCAD 2025 installed:

```powershell
set ACAD2025_DIR=C:\Program Files\Autodesk\AutoCAD 2025
dotnet build autocad\SurveyPro.sln -c Release
```

Copy the resulting `SurveyPro.CAD2025.dll` into `%APPDATA%\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle\Contents\` (or `Installer\Payload\` before rebuilding the `.exe`).

## Local Web Workbench Development

```bash
npm install
npm run dev
npm run build
```
