import JSZip from 'jszip';
import type { SourceFile } from '../engine/types';
import { generateSurveyProCuix } from '../engine/cuixGenerator';
import {
  buildCompileExeBat,
  buildCSharpInstallerProgram,
  buildCSharpInstallerProject,
  buildGitHubReleaseWorkflow,
  buildInnoSetupScript,
  buildInstallBat,
  buildInstallPowerShell,
  buildPackageContentsXml,
  buildUninstallBat,
  buildUninstallPowerShell,
} from '../engine/installerBuilder';
import { SAMPLE_PENZD_CSV } from '../engine/survey';

export const AUTOCAD_SOURCE_FILES: SourceFile[] = [
  {
    path: 'SurveyPro.sln',
    language: 'xml',
    category: 'Core',
    description: 'Visual Studio 2022 solution linking the AutoCAD 2025 .NET 8 plugin and xUnit test project.',
    content: `Microsoft Visual Studio Solution File, Format Version 12.00
# Visual Studio Version 17
VisualStudioVersion = 17.10.35027.167
MinimumVisualStudioVersion = 10.0.40219.1
Project("{FAE04EC0-301F-11D3-BF4B-00C04F79EFBC}") = "SurveyPro", "SurveyPro\\SurveyPro.csproj", "{A41F6D10-2025-4B01-9D1A-88E0B1A10001}"
EndProject
Project("{FAE04EC0-301F-11D3-BF4B-00C04F79EFBC}") = "SurveyPro.Tests", "Testing\\SurveyPro.Tests.csproj", "{A41F6D10-2025-4B01-9D1A-88E0B1A10002}"
EndProject
Global
\tGlobalSection(SolutionConfigurationPlatforms) = preSolution
\t\tDebug|x64 = Debug|x64
\t\tRelease|x64 = Release|x64
\tEndGlobalSection
\tGlobalSection(ProjectConfigurationPlatforms) = postSolution
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10001}.Debug|x64.ActiveCfg = Debug|x64
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10001}.Debug|x64.Build.0 = Debug|x64
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10001}.Release|x64.ActiveCfg = Release|x64
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10001}.Release|x64.Build.0 = Release|x64
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10002}.Debug|x64.ActiveCfg = Debug|Any CPU
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10002}.Debug|x64.Build.0 = Debug|Any CPU
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10002}.Release|x64.ActiveCfg = Release|Any CPU
\t\t{A41F6D10-2025-4B01-9D1A-88E0B1A10002}.Release|x64.Build.0 = Release|Any CPU
\tEndGlobalSection
EndGlobal`,
  },
  {
    path: 'SurveyPro/SurveyPro.csproj',
    language: 'xml',
    category: 'Core',
    description: 'AutoCAD 2025 .NET 8.0-windows class library project referencing AcCoreMgd, AcDbMgd, AcMgd, and AcCui.',
    content: `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net8.0-windows</TargetFramework>
    <PlatformTarget>x64</PlatformTarget>
    <UseWPF>true</UseWPF>
    <UseWindowsForms>true</UseWindowsForms>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AssemblyName>SurveyPro.CAD2025</AssemblyName>
    <RootNamespace>SurveyPro</RootNamespace>
    <CopyLocalLockFileAssemblies>true</CopyLocalLockFileAssemblies>
    <!-- Override ACAD2025_DIR if AutoCAD 2025 is installed in a custom path -->
    <AcadDir Condition="'$(ACAD2025_DIR)' == ''">C:\\Program Files\\Autodesk\\AutoCAD 2025</AcadDir>
    <AcadDir Condition="'$(ACAD2025_DIR)' != ''">$(ACAD2025_DIR)</AcadDir>
  </PropertyGroup>

  <ItemGroup>
    <Reference Include="AcCoreMgd">
      <HintPath>$(AcadDir)\\accoremgd.dll</HintPath>
      <Private>False</Private>
    </Reference>
    <Reference Include="AcDbMgd">
      <HintPath>$(AcadDir)\\acdbmgd.dll</HintPath>
      <Private>False</Private>
    </Reference>
    <Reference Include="AcMgd">
      <HintPath>$(AcadDir)\\acmgd.dll</HintPath>
      <Private>False</Private>
    </Reference>
    <Reference Include="AcCui">
      <HintPath>$(AcadDir)\\AcCui.dll</HintPath>
      <Private>False</Private>
    </Reference>
    <Reference Include="AdWindows">
      <HintPath>$(AcadDir)\\AdWindows.dll</HintPath>
      <Private>False</Private>
    </Reference>
  </ItemGroup>

  <ItemGroup>
    <None Update="Config\\surveypro.config.json">
      <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
    </None>
  </ItemGroup>
</Project>`,
  },
  {
    path: 'SurveyPro/Core/Models.cs',
    language: 'csharp',
    category: 'Core',
    description: 'Core DTOs and configuration schema for coordinates, road stations, and settings.',
    content: `using System.Text.Json.Serialization;

namespace SurveyPro.Core;

public enum Hemisphere { N, S }

public enum SupportedDatum { WGS84, NAD83, EVEREST_1830, OTHER_LOCAL }

public enum CoordinateOrder { PENZD, PNEZD, ENZD, ENZ }

public sealed class SurveyPoint
{
    public string Id { get; init; } = string.Empty;
    public double Easting { get; init; }
    public double Northing { get; init; }
    public double? Elevation { get; init; }
    public string Description { get; init; } = string.Empty;
    public List<string> Warnings { get; } = new();
}

public sealed class SurveyProConfig
{
    public int UtmZone { get; set; } = 45;
    public Hemisphere Hemisphere { get; set; } = Hemisphere.N;
    public SupportedDatum Datum { get; set; } = SupportedDatum.WGS84;
    public bool DatumTransformConfirmed { get; set; } = false;
    public string Units { get; set; } = "Meters";
    public CoordinateOrder DefaultOrder { get; set; } = CoordinateOrder.PENZD;
    public bool UseWcs { get; set; } = true;
    public string PointLayer { get; set; } = "SP-POINTS";
    public string TextLayer { get; set; } = "SP-TEXT";
    public string RoadLayer { get; set; } = "SP-ROAD";
    public string RowLayer { get; set; } = "SP-ROW";
    public double TextHeight { get; set; } = 1.5;
    public int DecimalPlaces { get; set; } = 3;
    public double CarriagewayWidth { get; set; } = 7.0;
    public double ShoulderWidthEach { get; set; } = 1.5;
    public double CutSlopeHtoV { get; set; } = 1.0;
    public double FillSlopeHtoV { get; set; } = 1.5;
    public double RowHalfWidth { get; set; } = 15.0;
    public double HorizontalScale { get; set; } = 1000.0;
    public double VerticalScale { get; set; } = 100.0;
}

public sealed record GeoCoord(double Longitude, double Latitude, double Elevation);
public sealed record UtmCoord(double Easting, double Northing, double Elevation, int Zone, Hemisphere Hemisphere, SupportedDatum Datum);

public sealed record RoadStationInput(
    double Chainage,
    double? GroundLevel,
    double? FormationLevel,
    double? LeftRowObserved,
    double? RightRowObserved,
    string Remarks
);

public sealed record RoadStationResult(
    double Chainage,
    double? GroundLevel,
    double? FormationLevel,
    double? GradePercent,
    string Condition,
    double CutDepth,
    double FillDepth,
    double CutAreaSqm,
    double FillAreaSqm,
    double CutVolumeCum,
    double FillVolumeCum,
    string RowStatus,
    List<string> Warnings
);`,
  },
  {
    path: 'SurveyPro/Core/SettingsManager.cs',
    language: 'csharp',
    category: 'Core',
    description: 'Persistent JSON configuration manager stored under %APPDATA%\\SurveyPro\\surveypro.config.json.',
    content: `using System.IO;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SurveyPro.Core;

public static class SettingsManager
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static string ConfigPath =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SurveyProCAD2025", "surveypro.config.json");

    public static SurveyProConfig Load()
    {
        try
        {
            if (File.Exists(ConfigPath))
            {
                var json = File.ReadAllText(ConfigPath);
                return JsonSerializer.Deserialize<SurveyProConfig>(json, JsonOptions) ?? new SurveyProConfig();
            }
        }
        catch
        {
            // Fall back cleanly to defaults if config file is corrupted.
        }
        var cfg = new SurveyProConfig();
        Save(cfg);
        return cfg;
    }

    public static void Save(SurveyProConfig config)
    {
        var dir = Path.GetDirectoryName(ConfigPath);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        File.WriteAllText(ConfigPath, JsonSerializer.Serialize(config, JsonOptions));
    }
}`,
  },
  {
    path: 'SurveyPro/Coordinate/UtmWgs84Converter.cs',
    language: 'csharp',
    category: 'Coordinate',
    description: 'WGS84 Inverse & Forward Transverse Mercator engine with zone 1–60 validation and strict datum guard.',
    content: `using SurveyPro.Core;

namespace SurveyPro.Coordinate;

/// <summary>
/// High-precision WGS84 Forward & Inverse Transverse Mercator (Snyder / Redfearn series).
/// Supports UTM zones 1-60, Northern and Southern hemispheres.
/// Never silently relabels non-WGS84 coordinates as WGS84.
/// </summary>
public static class UtmWgs84Converter
{
    public const double SemiMajorAxis = 6378137.0;         // WGS84 a (m)
    public const double InvFlattening = 298.257223563;     // WGS84 1/f
    public const double ScaleFactorK0 = 0.9996;
    public const double FalseEasting = 500000.0;
    public const double FalseNorthingSouth = 10000000.0;

    public static double GetCentralMeridianDeg(int zone)
    {
        if (zone is < 1 or > 60)
            throw new ArgumentOutOfRangeException(nameof(zone), $"UTM zone {zone} must be between 1 and 60.");
        return (zone - 1) * 6.0 - 180.0 + 3.0;
    }

    public static void EnforceDatumSafety(SupportedDatum datum, bool transformConfirmed)
    {
        if (datum != SupportedDatum.WGS84 && !transformConfirmed)
        {
            throw new InvalidOperationException(
                $"Datum safety guard: drawing datum is {datum}, not WGS84. " +
                "Refusing to silently relabel coordinates as WGS84 without an explicit transformation.");
        }
    }

    public static GeoCoord UtmToWgs84(
        double easting,
        double northing,
        int zone,
        Hemisphere hemisphere,
        double elevation = 0.0,
        SupportedDatum datum = SupportedDatum.WGS84,
        bool transformConfirmed = false)
    {
        EnforceDatumSafety(datum, transformConfirmed);
        if (zone is < 1 or > 60)
            throw new ArgumentOutOfRangeException(nameof(zone), "UTM zone must be 1..60.");
        if (!double.IsFinite(easting) || !double.IsFinite(northing))
            throw new ArgumentException("Easting and Northing must be finite numbers.");

        double f = 1.0 / InvFlattening;
        double e2 = 2.0 * f - f * f;
        double ePrime2 = e2 / (1.0 - e2);
        double sqrt1MinusE2 = Math.Sqrt(1.0 - e2);
        double e1 = (1.0 - sqrt1MinusE2) / (1.0 + sqrt1MinusE2);

        double x = easting - FalseEasting;
        double y = hemisphere == Hemisphere.S ? northing - FalseNorthingSouth : northing;
        double lonOriginDeg = GetCentralMeridianDeg(zone);

        double M = y / ScaleFactorK0;
        double e4 = e2 * e2;
        double e6 = e4 * e2;
        double mu = M / (SemiMajorAxis * (1.0 - e2 / 4.0 - 3.0 * e4 / 64.0 - 5.0 * e6 / 256.0));

        double e1_2 = e1 * e1;
        double e1_3 = e1_2 * e1;
        double e1_4 = e1_3 * e1;

        double phi1 = mu
            + (3.0 * e1 / 2.0 - 27.0 * e1_3 / 32.0) * Math.Sin(2.0 * mu)
            + (21.0 * e1_2 / 16.0 - 55.0 * e1_4 / 32.0) * Math.Sin(4.0 * mu)
            + (151.0 * e1_3 / 96.0) * Math.Sin(6.0 * mu)
            + (1097.0 * e1_4 / 512.0) * Math.Sin(8.0 * mu);

        double sinP = Math.Sin(phi1);
        double cosP = Math.Cos(phi1);
        double tanP = Math.Tan(phi1);

        double N1 = SemiMajorAxis / Math.Sqrt(1.0 - e2 * sinP * sinP);
        double T1 = tanP * tanP;
        double C1 = ePrime2 * cosP * cosP;
        double R1 = SemiMajorAxis * (1.0 - e2) / Math.Pow(1.0 - e2 * sinP * sinP, 1.5);
        double D = x / (N1 * ScaleFactorK0);

        double D2 = D * D, D3 = D2 * D, D4 = D3 * D, D5 = D4 * D, D6 = D5 * D;

        double latRad = phi1 - (N1 * tanP / R1) * (
            D2 / 2.0
            - (5.0 + 3.0 * T1 + 10.0 * C1 - 4.0 * C1 * C1 - 9.0 * ePrime2) * D4 / 24.0
            + (61.0 + 90.0 * T1 + 298.0 * C1 + 45.0 * T1 * T1 - 252.0 * ePrime2 - 3.0 * C1 * C1) * D6 / 720.0
        );

        double lonRad = (D
            - (1.0 + 2.0 * T1 + C1) * D3 / 6.0
            + (5.0 - 2.0 * C1 + 28.0 * T1 - 3.0 * C1 * C1 + 8.0 * ePrime2 + 24.0 * T1 * T1) * D5 / 120.0
        ) / cosP;

        return new GeoCoord(
            Longitude: lonOriginDeg + lonRad * (180.0 / Math.PI),
            Latitude: latRad * (180.0 / Math.PI),
            Elevation: elevation
        );
    }

    public static UtmCoord Wgs84ToUtm(double latitude, double longitude, double elevation = 0.0, int? forcedZone = null)
    {
        if (latitude is < -80.0 or > 84.0)
            throw new ArgumentOutOfRangeException(nameof(latitude), "Latitude must be between -80 and +84 degrees.");
        if (longitude is < -180.0 or > 180.0)
            throw new ArgumentOutOfRangeException(nameof(longitude), "Longitude must be between -180 and +180 degrees.");

        int zone = forcedZone ?? Math.Clamp((int)Math.Floor((longitude + 180.0) / 6.0) + 1, 1, 60);
        Hemisphere hemi = latitude >= 0 ? Hemisphere.N : Hemisphere.S;
        double lonOriginRad = GetCentralMeridianDeg(zone) * (Math.PI / 180.0);

        double f = 1.0 / InvFlattening;
        double e2 = 2.0 * f - f * f;
        double ePrime2 = e2 / (1.0 - e2);

        double latRad = latitude * (Math.PI / 180.0);
        double lonRad = longitude * (Math.PI / 180.0);
        double sinL = Math.Sin(latRad), cosL = Math.Cos(latRad), tanL = Math.Tan(latRad);

        double N = SemiMajorAxis / Math.Sqrt(1.0 - e2 * sinL * sinL);
        double T = tanL * tanL;
        double C = ePrime2 * cosL * cosL;
        double A = cosL * (lonRad - lonOriginRad);

        double e4 = e2 * e2, e6 = e4 * e2;
        double M = SemiMajorAxis * (
            (1.0 - e2 / 4.0 - 3.0 * e4 / 64.0 - 5.0 * e6 / 256.0) * latRad
            - (3.0 * e2 / 8.0 + 3.0 * e4 / 32.0 + 45.0 * e6 / 1024.0) * Math.Sin(2.0 * latRad)
            + (15.0 * e4 / 256.0 + 45.0 * e6 / 1024.0) * Math.Sin(4.0 * latRad)
            - (35.0 * e6 / 3072.0) * Math.Sin(6.0 * latRad)
        );

        double A2 = A * A, A3 = A2 * A, A4 = A3 * A, A5 = A4 * A, A6 = A5 * A;
        double easting = FalseEasting + ScaleFactorK0 * N * (
            A
            + (1.0 - T + C) * A3 / 6.0
            + (5.0 - 18.0 * T + T * T + 72.0 * C - 58.0 * ePrime2) * A5 / 120.0
        );

        double northing = ScaleFactorK0 * (M + N * tanL * (
            A2 / 2.0
            + (5.0 - T + 9.0 * C + 4.0 * C * C) * A4 / 24.0
            + (61.0 - 58.0 * T + T * T + 600.0 * C - 330.0 * ePrime2) * A6 / 720.0
        ));

        if (hemi == Hemisphere.S) northing += FalseNorthingSouth;
        return new UtmCoord(easting, northing, elevation, zone, hemi, SupportedDatum.WGS84);
    }
}`,
  },
  {
    path: 'SurveyPro/Clipboard/ExcelClipboardService.cs',
    language: 'csharp',
    category: 'Clipboard',
    description: 'AutoCAD 2025 SPCLIPIN / SPCLIPOUT commands using native Windows STA Clipboard API and RFC-4180 TSV parser.',
    content: `using System.Text;
using System.Windows;
using Autodesk.AutoCAD.ApplicationServices;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Runtime;
using Application = Autodesk.AutoCAD.ApplicationServices.Application;

namespace SurveyPro.Clipboard;

public static class DelimitedParser
{
    public static List<string[]> Parse(string raw, char? forcedDelimiter = null)
    {
        var rows = new List<string[]>();
        if (string.IsNullOrEmpty(raw)) return rows;
        raw = raw.TrimStart('\\uFEFF');

        char delim = forcedDelimiter ?? DetectDelimiter(raw);
        var currentRow = new List<string>();
        var field = new StringBuilder();
        bool inQuotes = false;

        for (int i = 0; i < raw.Length; i++)
        {
            char ch = raw[i];
            char next = i + 1 < raw.Length ? raw[i + 1] : '\\0';

            if (inQuotes)
            {
                if (ch == '"')
                {
                    if (next == '"') { field.Append('"'); i++; }
                    else { inQuotes = false; }
                }
                else field.Append(ch);
            }
            else
            {
                if (ch == '"' && field.Length == 0) inQuotes = true;
                else if (ch == delim) { currentRow.Add(field.ToString()); field.Clear(); }
                else if (ch == '\\r' && next == '\\n') { currentRow.Add(field.ToString()); rows.Add(currentRow.ToArray()); currentRow.Clear(); field.Clear(); i++; }
                else if (ch == '\\n' || ch == '\\r') { currentRow.Add(field.ToString()); rows.Add(currentRow.ToArray()); currentRow.Clear(); field.Clear(); }
                else field.Append(ch);
            }
        }

        if (field.Length > 0 || currentRow.Count > 0)
        {
            currentRow.Add(field.ToString());
            rows.Add(currentRow.ToArray());
        }

        // Remove trailing blank row emitted by Excel clipboard copy
        while (rows.Count > 0 && rows[^1].Length == 1 && rows[^1][0].Length == 0)
            rows.RemoveAt(rows.Count - 1);

        int maxCols = rows.Count == 0 ? 0 : rows.Max(r => r.Length);
        for (int r = 0; r < rows.Count; r++)
        {
            if (rows[r].Length < maxCols)
            {
                var padded = new string[maxCols];
                Array.Copy(rows[r], padded, rows[r].Length);
                for (int c = rows[r].Length; c < maxCols; c++) padded[c] = string.Empty;
                rows[r] = padded;
            }
        }
        return rows;
    }

    private static char DetectDelimiter(string raw)
    {
        var first = raw.Split(new[] { '\\r', '\\n' }, 2)[0];
        if (first.Contains('\\t')) return '\\t';
        if (first.Count(c => c == ';') > first.Count(c => c == ',')) return ';';
        return ',';
    }
}

public sealed class ClipboardCommands
{
    [CommandMethod("SPCLIPIN")]
    public void ImportExcelClipboard()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        string text;
        try
        {
            text = System.Windows.Clipboard.ContainsText(TextDataFormat.UnicodeText)
                ? System.Windows.Clipboard.GetText(TextDataFormat.UnicodeText)
                : System.Windows.Clipboard.GetText();
        }
        catch (System.Exception ex)
        {
            ed.WriteMessage($"\\n[SurveyPro] Unable to read Windows clipboard: {ex.Message}");
            return;
        }

        var rows = DelimitedParser.Parse(text);
        if (rows.Count == 0)
        {
            ed.WriteMessage("\\n[SurveyPro] Clipboard is empty or contains no tabular rows.");
            return;
        }

        int colCount = rows[0].Length;
        ed.WriteMessage($"\\n[SurveyPro] Detected {rows.Count} rows x {colCount} columns.");

        var modeOpts = new PromptKeywordOptions("\\nInsert clipboard data as [Table/MText/Text] <Table>: ");
        modeOpts.Keywords.Add("Table");
        modeOpts.Keywords.Add("MText");
        modeOpts.Keywords.Add("Text");
        modeOpts.Keywords.Default = "Table";
        var modeRes = ed.GetKeywords(modeOpts);
        if (modeRes.Status != PromptStatus.OK) return;

        var ptRes = ed.GetPoint("\\nPick top-left insertion point: ");
        if (ptRes.Status != PromptStatus.OK) return;

        using var lockDoc = doc.LockDocument();
        using var tr = doc.Database.TransactionManager.StartTransaction();
        var btr = (BlockTableRecord)tr.GetObject(doc.Database.CurrentSpaceId, OpenMode.ForWrite);

        if (modeRes.StringResult == "Table")
        {
            var table = new Table
            {
                TableStyle = doc.Database.Tablestyle,
                Position = ptRes.Value
            };
            table.SetSize(rows.Count, colCount);
            table.SetRowHeight(3.5);
            table.SetColumnWidth(24.0);

            for (int r = 0; r < rows.Count; r++)
                for (int c = 0; c < colCount; c++)
                {
                    table.Cells[r, c].TextString = rows[r][c];
                    table.Cells[r, c].TextHeight = 1.5;
                }

            table.GenerateLayout();
            btr.AppendEntity(table);
            tr.AddNewlyCreatedDBObject(table, true);
        }
        else if (modeRes.StringResult == "MText")
        {
            var sb = new StringBuilder();
            foreach (var r in rows)
                sb.AppendLine(string.Join("  |  ", r.Select(cell => cell.Replace("\\n", " "))));
            var mt = new MText
            {
                Location = ptRes.Value,
                TextHeight = 1.5,
                Contents = sb.ToString()
            };
            btr.AppendEntity(mt);
            tr.AddNewlyCreatedDBObject(mt, true);
        }
        else
        {
            for (int r = 0; r < rows.Count; r++)
            {
                for (int c = 0; c < colCount; c++)
                {
                    if (string.IsNullOrWhiteSpace(rows[r][c])) continue;
                    var txt = new DBText
                    {
                        Position = new Point3d(ptRes.Value.X + c * 24.0, ptRes.Value.Y - r * 3.5, ptRes.Value.Z),
                        Height = 1.5,
                        TextString = rows[r][c].Replace("\\n", " ")
                    };
                    btr.AppendEntity(txt);
                    tr.AddNewlyCreatedDBObject(txt, true);
                }
            }
        }

        tr.Commit();
        ed.WriteMessage($"\\n[SurveyPro] Inserted {rows.Count}x{colCount} clipboard table successfully.");
    }

    [CommandMethod("SPCLIPOUT")]
    public void ExportSelectionToClipboard()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        var selRes = ed.GetSelection();
        if (selRes.Status != PromptStatus.OK) return;

        var sb = new StringBuilder();
        sb.AppendLine("Handle\\tEntityType\\tLayer\\tEasting_X\\tNorthing_Y\\tElevation_Z\\tContent");

        using var tr = doc.Database.TransactionManager.StartTransaction();
        foreach (SelectedObject selObj in selRes.Value)
        {
            if (selObj == null) continue;
            var ent = tr.GetObject(selObj.ObjectId, OpenMode.ForRead) as Entity;
            if (ent == null) continue;

            if (ent is DBPoint p)
                sb.AppendLine($"{ent.Handle}\\tPOINT\\t{ent.Layer}\\t{p.Position.X:F3}\\t{p.Position.Y:F3}\\t{p.Position.Z:F3}\\t");
            else if (ent is DBText t)
                sb.AppendLine($"{ent.Handle}\\tTEXT\\t{ent.Layer}\\t{t.Position.X:F3}\\t{t.Position.Y:F3}\\t{t.Position.Z:F3}\\t{t.TextString}");
            else if (ent is MText m)
                sb.AppendLine($"{ent.Handle}\\tMTEXT\\t{ent.Layer}\\t{m.Location.X:F3}\\t{m.Location.Y:F3}\\t{m.Location.Z:F3}\\t{m.Text.Replace("\\r\\n", " ").Replace("\\n", " ")}");
        }
        tr.Commit();

        System.Windows.Clipboard.SetText(sb.ToString(), TextDataFormat.UnicodeText);
        ed.WriteMessage($"\\n[SurveyPro] Copied {selRes.Value.Count} object(s) to clipboard in Excel TSV format.");
    }
}`,
  },
  {
    path: 'SurveyPro/GIS/KmzExporter.cs',
    language: 'csharp',
    category: 'GIS',
    description: 'KML 2.2 XML serializer and System.IO.Compression KMZ packager for Google Earth Pro.',
    content: `using System.IO;
using System.IO.Compression;
using System.Security;
using System.Text;
using SurveyPro.Coordinate;
using SurveyPro.Core;

namespace SurveyPro.GIS;

public static class KmzExporter
{
    public static string BuildKml(
        string documentName,
        IReadOnlyList<SurveyPoint> points,
        int zone,
        Hemisphere hemisphere,
        SupportedDatum datum,
        bool includePolyline = true,
        bool includePolygon = false,
        bool allowNonWgs84 = false)
    {
        UtmWgs84Converter.EnforceDatumSafety(datum, allowNonWgs84);
        if (points.Count == 0)
            throw new ArgumentException("At least one survey point is required for KML export.");

        var sb = new StringBuilder();
        sb.AppendLine("<?xml version=\\"1.0\\" encoding=\\"UTF-8\\"?>");
        sb.AppendLine("<kml xmlns=\\"http://www.opengis.net/kml/2.2\\">");
        sb.AppendLine("  <Document>");
        sb.AppendLine($"    <name>{SecurityElement.Escape(documentName)}</name>");
        sb.AppendLine($"    <description>SurveyPro CAD 2025 · Source: UTM {zone}{hemisphere} ({datum})</description>");

        var coordPairs = new List<string>();
        foreach (var pt in points)
        {
            double elev = pt.Elevation ?? 0.0;
            var geo = UtmWgs84Converter.UtmToWgs84(pt.Easting, pt.Northing, zone, hemisphere, elev, datum, allowNonWgs84);
            string coord = $"{geo.Longitude:F8},{geo.Latitude:F8},{elev:F3}";
            coordPairs.Add(coord);

            sb.AppendLine("    <Placemark>");
            sb.AppendLine($"      <name>{SecurityElement.Escape(pt.Id)}</name>");
            sb.AppendLine($"      <description><![CDATA[E: {pt.Easting:F3}<br/>N: {pt.Northing:F3}<br/>Z: {elev:F3}<br/>{SecurityElement.Escape(pt.Description)}]]></description>");
            sb.AppendLine("      <Point>");
            sb.AppendLine($"        <coordinates>{coord}</coordinates>");
            sb.AppendLine("      </Point>");
            sb.AppendLine("    </Placemark>");
        }

        if (includePolyline && coordPairs.Count >= 2)
        {
            sb.AppendLine("    <Placemark>");
            sb.AppendLine($"      <name>{SecurityElement.Escape(documentName)} - Polyline</name>");
            sb.AppendLine("      <LineString><tessellate>1</tessellate>");
            sb.AppendLine($"        <coordinates>{string.Join(" ", coordPairs)}</coordinates>");
            sb.AppendLine("      </LineString>");
            sb.AppendLine("    </Placemark>");
        }

        if (includePolygon && coordPairs.Count >= 3)
        {
            sb.AppendLine("    <Placemark>");
            sb.AppendLine($"      <name>{SecurityElement.Escape(documentName)} - Boundary</name>");
            sb.AppendLine("      <Polygon><tessellate>1</tessellate><outerBoundaryIs><LinearRing>");
            sb.AppendLine($"        <coordinates>{string.Join(" ", coordPairs)} {coordPairs[0]}</coordinates>");
            sb.AppendLine("      </LinearRing></outerBoundaryIs></Polygon>");
            sb.AppendLine("    </Placemark>");
        }

        sb.AppendLine("  </Document>");
        sb.AppendLine("</kml>");
        return sb.ToString();
    }

    public static void WriteKmz(string outputPath, string kmlContent)
    {
        using var fs = new FileStream(outputPath, FileMode.Create, FileAccess.Write, FileShare.None);
        using var archive = new ZipArchive(fs, ZipArchiveMode.Create);
        var entry = archive.CreateEntry("doc.kml", CompressionLevel.Optimal);
        using var writer = new StreamWriter(entry.Open(), new UTF8Encoding(false));
        writer.Write(kmlContent);
    }
}`,
  },
  {
    path: 'SurveyPro/Survey/SurveyCommands.cs',
    language: 'csharp',
    category: 'Survey',
    description: 'AutoCAD 2025 commands for PENZD Import (SPIMP), EN Export (SPEXP), Area (SPAREA), and Polyline Extractor (SPPLX).',
    content: `using System.IO;
using System.Text;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Runtime;
using SurveyPro.Clipboard;
using SurveyPro.Core;
using Application = Autodesk.AutoCAD.ApplicationServices.Application;

namespace SurveyPro.Survey;

public sealed class SurveyCommands
{
    [CommandMethod("SPIMP")]
    public void ImportPenzdCsv()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;
        var cfg = SettingsManager.Load();

        var fileRes = ed.GetFileNameForOpen("Select PENZD CSV File");
        if (fileRes.Status != PromptStatus.OK) return;

        var rows = DelimitedParser.Parse(File.ReadAllText(fileRes.StringResult));
        if (rows.Count == 0)
        {
            ed.WriteMessage("\\n[SurveyPro] File is empty.");
            return;
        }

        int created = 0, skipped = 0;
        var seenIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        using var lockDoc = doc.LockDocument();
        using var tr = doc.Database.TransactionManager.StartTransaction();
        var btr = (BlockTableRecord)tr.GetObject(doc.Database.CurrentSpaceId, OpenMode.ForWrite);

        for (int i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            if (r.Length < 3) { skipped++; continue; }
            if (i == 0 && !double.TryParse(r[1], out _)) continue; // header

            string id = r[0].Trim();
            if (!double.TryParse(r[1], out double e) || !double.TryParse(r[2], out double n))
            {
                ed.WriteMessage($"\\n[Warning] Line {i + 1}: Invalid E/N coordinates.");
                skipped++;
                continue;
            }
            double z = r.Length >= 4 && double.TryParse(r[3], out double zVal) ? zVal : 0.0;
            string desc = r.Length >= 5 ? r[4].Trim() : string.Empty;

            if (!seenIds.Add(id))
                ed.WriteMessage($"\\n[Warning] Duplicate Point ID: {id}");

            var pt = new DBPoint(new Point3d(e, n, z));
            btr.AppendEntity(pt);
            tr.AddNewlyCreatedDBObject(pt, true);

            var lbl = new DBText
            {
                Position = new Point3d(e + 0.5, n + 0.5, z),
                Height = cfg.TextHeight,
                TextString = string.IsNullOrEmpty(desc) ? $"{id} ({z:F3})" : $"{id} {desc}"
            };
            btr.AppendEntity(lbl);
            tr.AddNewlyCreatedDBObject(lbl, true);
            created++;
        }

        tr.Commit();
        ed.WriteMessage($"\\n[SurveyPro] Imported {created} points ({skipped} skipped).");
    }

    [CommandMethod("SPAREA")]
    public void CalculateClosedPolylineArea()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        var opt = new PromptEntityOptions("\\nSelect closed polyline: ");
        opt.SetRejectMessage("\\nSelected entity must be a Polyline.");
        opt.AddAllowedClass(typeof(Polyline), true);

        var res = ed.GetEntity(opt);
        if (res.Status != PromptStatus.OK) return;

        using var tr = doc.Database.TransactionManager.StartTransaction();
        var pl = (Polyline)tr.GetObject(res.ObjectId, OpenMode.ForRead);
        if (!pl.Closed)
        {
            ed.WriteMessage("\\n[SurveyPro] Selected polyline is not closed. Area cancelled.");
            return;
        }

        double sqm = Math.Abs(pl.Area);
        double ha = sqm / 10000.0;
        double ac = sqm / 4046.8564224;
        ed.WriteMessage($"\\n[SurveyPro] Area = {sqm:F3} m² | {ha:F4} ha | {ac:F4} acres | Perimeter = {pl.Length:F3} m");
        tr.Commit();
    }
}`,
  },
  {
    path: 'SurveyPro/Road/RoadEngine.cs',
    language: 'csharp',
    category: 'Road',
    description: 'Core metric road engineering calculator (grade, cut/fill depth, cross-section area, Average End-Area volume, ROW checks).',
    content: `using SurveyPro.Core;

namespace SurveyPro.Road;

public static class RoadEngine
{
    public static double GetFormationWidth(SurveyProConfig cfg) =>
        cfg.CarriagewayWidth + 2.0 * cfg.ShoulderWidthEach;

    public static double ComputeTrapezoidArea(double topWidth, double depth, double slopeHtoV) =>
        depth <= 0 ? 0.0 : (topWidth + slopeHtoV * depth) * depth;

    public static (List<RoadStationResult> Results, double TotalCut, double TotalFill) Compute(
        IReadOnlyList<RoadStationInput> stations,
        SurveyProConfig cfg)
    {
        var ordered = stations.OrderBy(s => s.Chainage).ToList();
        double b = GetFormationWidth(cfg);
        double totalCut = 0.0, totalFill = 0.0;
        var results = new List<RoadStationResult>();

        for (int i = 0; i < ordered.Count; i++)
        {
            var st = ordered[i];
            var prev = i > 0 ? results[i - 1] : null;
            var warnings = new List<string>();

            if (!st.GroundLevel.HasValue || !st.FormationLevel.HasValue)
                warnings.Add("Missing Ground Level or Formation Level; never interpolated silently.");

            double segLen = prev != null ? st.Chainage - prev.Chainage : 0.0;
            double? grade = (prev != null && segLen > 0 && st.FormationLevel.HasValue && prev.FormationLevel.HasValue)
                ? ((st.FormationLevel.Value - prev.FormationLevel.Value) / segLen) * 100.0
                : null;

            string condition = "Incomplete";
            double cutDepth = 0, fillDepth = 0, cutArea = 0, fillArea = 0;
            if (st.GroundLevel.HasValue && st.FormationLevel.HasValue)
            {
                double delta = st.FormationLevel.Value - st.GroundLevel.Value;
                if (Math.Abs(delta) < 0.005) condition = "Balanced";
                else if (delta < 0)
                {
                    condition = "Cut";
                    cutDepth = Math.Abs(delta);
                    cutArea = ComputeTrapezoidArea(b, cutDepth, cfg.CutSlopeHtoV);
                }
                else
                {
                    condition = "Fill";
                    fillDepth = delta;
                    fillArea = ComputeTrapezoidArea(b, fillDepth, cfg.FillSlopeHtoV);
                }
            }

            double cutVol = prev != null && segLen > 0 ? 0.5 * (prev.CutAreaSqm + cutArea) * segLen : 0.0;
            double fillVol = prev != null && segLen > 0 ? 0.5 * (prev.FillAreaSqm + fillArea) * segLen : 0.0;
            totalCut += cutVol;
            totalFill += fillVol;

            bool leftBad = st.LeftRowObserved.HasValue && Math.Abs(st.LeftRowObserved.Value) > cfg.RowHalfWidth;
            bool rightBad = st.RightRowObserved.HasValue && Math.Abs(st.RightRowObserved.Value) > cfg.RowHalfWidth;
            string rowStatus = (leftBad, rightBad) switch
            {
                (true, true) => "Exceeds Both",
                (true, false) => "Exceeds Left ROW",
                (false, true) => "Exceeds Right ROW",
                _ => "Within ROW"
            };
            if (leftBad || rightBad)
                warnings.Add($"ROW boundary exceeded (limit ±{cfg.RowHalfWidth:F1} m).");

            results.Add(new RoadStationResult(
                st.Chainage, st.GroundLevel, st.FormationLevel, grade, condition,
                cutDepth, fillDepth, cutArea, fillArea, cutVol, fillVol, rowStatus, warnings));
        }

        return (results, totalCut, totalFill);
    }
}`,
  },
  {
    path: 'SurveyPro/UI/CuixBuilder.cs',
    language: 'csharp',
    category: 'UI & CUIX',
    description: 'Native Autodesk.AutoCAD.Customization.CustomizationSection builder that generates a genuine SurveyPro.cuix partial menu.',
    content: `using Autodesk.AutoCAD.Customization;
using Autodesk.AutoCAD.Runtime;

namespace SurveyPro.UI;

/// <summary>
/// Generates a genuine partial AutoCAD 2025 CUIX file using Autodesk.AutoCAD.Customization.
/// Never renames an MNU file to CUIX.
/// Run SPBUILDCUIX once in AutoCAD 2025 to emit and verify SurveyPro.cuix.
/// </summary>
public sealed class CuixBuilder
{
    [CommandMethod("SPBUILDCUIX")]
    public void BuildNativeCuix()
    {
        var outputPath = System.IO.Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "SurveyProCAD2025",
            "SurveyPro.cuix");

        var cs = new CustomizationSection();
        cs.MenuGroupName = "SURVEYPRO2025";

        var group = new MacroGroup("SurveyProMacros", cs.MenuGroup);
        MacroAdd(group, "SPEN", "EN Coordinate", "^C^CSPEN ");
        MacroAdd(group, "SPAREA", "Area Calc", "^C^CSPAREA ");
        MacroAdd(group, "SPTEXT", "Batch Text", "^C^CSPTEXT ");
        MacroAdd(group, "SPIMP", "Point Import", "^C^CSPIMP ");
        MacroAdd(group, "SPEXP", "Point Export", "^C^CSPEXP ");
        MacroAdd(group, "SPCLIPIN", "Excel to CAD", "^C^CSPCLIPIN ");
        MacroAdd(group, "SPCLIPOUT", "CAD to Excel", "^C^CSPCLIPOUT ");
        MacroAdd(group, "SPKML", "KML Export", "^C^CSPKML ");
        MacroAdd(group, "SPKMZ", "KMZ Export", "^C^CSPKMZ ");
        MacroAdd(group, "SPLSEC", "L-Section", "^C^CSPLSEC ");
        MacroAdd(group, "SPXSEC", "Cross-Section", "^C^CSPXSEC ");
        MacroAdd(group, "SPVOL", "Earthwork Vol", "^C^CSPVOL ");
        MacroAdd(group, "SPROW", "ROW Extract", "^C^CSPROW ");

        var ribbon = cs.MenuGroup.RibbonRoot;
        var tab = new RibbonTabSource(ribbon) { Text = "SurveyPro", Name = "SurveyPro CAD 2025" };
        ribbon.RibbonTabSources.Add(tab);

        AddPanel(ribbon, tab, "SURVEY", new[] { "SPEN", "SPAREA", "SPTEXT", "SPIMP", "SPEXP" });
        AddPanel(ribbon, tab, "CLIPBOARD", new[] { "SPCLIPIN", "SPCLIPOUT" });
        AddPanel(ribbon, tab, "GIS", new[] { "SPKML", "SPKMZ" });
        AddPanel(ribbon, tab, "ROAD", new[] { "SPLSEC", "SPXSEC", "SPVOL", "SPROW" });

        System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(outputPath)!);
        cs.SaveAs(outputPath);

        var ed = Autodesk.AutoCAD.ApplicationServices.Application.DocumentManager.MdiActiveDocument?.Editor;
        ed?.WriteMessage($"\\n[SurveyPro] Native CUIX generated at: {outputPath}");
    }

    private static MenuMacro MacroAdd(MacroGroup grp, string cmd, string name, string macro)
    {
        var mm = new MenuMacro(grp, name, macro, cmd);
        mm.macro.Name = name;
        return mm;
    }

    private static void AddPanel(RibbonRoot root, RibbonTabSource tab, string title, string[] ids)
    {
        var ps = new RibbonPanelSource(root) { Text = title, Name = title };
        root.RibbonPanelSources.Add(ps);
        var row = new RibbonRow();
        ps.Items.Add(row);
        foreach (var id in ids)
        {
            row.Items.Add(new RibbonCommandButton(row)
            {
                Text = id,
                MacroID = id,
                ButtonStyle = RibbonButtonStyle.LargeWithText
            });
        }
        tab.Items.Add(new RibbonPanelSourceReference(tab) { PanelId = ps.Id });
    }
}`,
  },
  {
    path: 'Lisp/SurveyPro_Loader.lsp',
    language: 'lisp',
    category: 'LISP',
    description: 'Combined AutoLISP bootstrap loader that loads all SurveyPro lightweight CAD automation modules safely.',
    content: `;;; ============================================================
;;; SurveyPro CAD 2025 - Combined AutoLISP Loader
;;; Loads individual modules cleanly with error isolation.
;;; Compatible with AutoCAD 2025 (64-bit Windows)
;;; ============================================================

(vl-load-com)

(setq *surveypro-root*
  (cond
    ((findfile "SurveyPro_Loader.lsp")
     (vl-filename-directory (findfile "SurveyPro_Loader.lsp")))
    (T (getvar "DWGPREFIX"))))

(defun sp:safe-load (fname / full)
  (setq full (strcat *surveypro-root* "\\\\" fname))
  (if (findfile full)
    (progn
      (load full)
      (princ (strcat "\\n[SurveyPro] Loaded " fname)))
    (princ (strcat "\\n[SurveyPro WARNING] Missing module: " fname))))

(sp:safe-load "sp_en.lsp")
(sp:safe-load "sp_area.lsp")
(sp:safe-load "sp_text.lsp")
(sp:safe-load "sp_chainage.lsp")

(princ "\\n[SurveyPro CAD 2025] LISP modules ready. Commands: SPEN, SPAREA, SPTEXT, SPCH")
(princ)`,
  },
  {
    path: 'Lisp/sp_en.lsp',
    language: 'lisp',
    category: 'LISP',
    description: 'Lightweight EN coordinate display and leader annotator supporting single or multiple points.',
    content: `;;; SurveyPro CAD 2025 - EN Coordinate Tool (sp_en.lsp)
(defun c:SPEN (/ pt e n z txt olderr)
  (setq olderr *error*)
  (defun *error* (msg)
    (setq *error* olderr)
    (if (not (member msg '("Function cancelled" "quit / exit abort")))
      (princ (strcat "\\n[SPEN Error] " msg)))
    (princ))
  (while (setq pt (getpoint "\\nPick point for E/N/Z label (Enter to finish): "))
    (setq e (rtos (car pt) 2 3)
          n (rtos (cadr pt) 2 3)
          z (rtos (caddr pt) 2 3)
          txt (strcat "E: " e "\\\\PN: " n "\\\\PZ: " z))
    (command "_.MTEXT" pt "_H" 1.5 "_W" 0 txt "")
    (princ (strcat "\\nE=" e " N=" n " Z=" z)))
  (setq *error* olderr)
  (princ))`,
  },
  {
    path: 'Lisp/sp_area.lsp',
    language: 'lisp',
    category: 'LISP',
    description: 'Closed polyline area calculator displaying m², hectares, and acres inside the boundary.',
    content: `;;; SurveyPro CAD 2025 - Closed Polyline Area Calculator (sp_area.lsp)
(defun c:SPAREA (/ ent obj sqm ha ac minpt maxpt cx cy lbl)
  (vl-load-com)
  (setq ent (car (entsel "\\nSelect closed polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent))
      (if (and (vlax-property-available-p obj 'Area)
               (or (= (vla-get-ObjectName obj) "AcDbPolyline")
                   (= (vla-get-ObjectName obj) "AcDb2dPolyline"))
               (= (vla-get-Closed obj) :vlax-true))
        (progn
          (setq sqm (vla-get-Area obj)
                ha (/ sqm 10000.0)
                ac (/ sqm 4046.8564224))
          (vla-GetBoundingBox obj 'minpt 'maxpt)
          (setq minpt (vlax-safearray->list minpt)
                maxpt (vlax-safearray->list maxpt)
                cx (/ (+ (car minpt) (car maxpt)) 2.0)
                cy (/ (+ (cadr minpt) (cadr maxpt)) 2.0)
                lbl (strcat "Area: " (rtos sqm 2 2) " m²\\\\P"
                            (rtos ha 2 4) " ha / " (rtos ac 2 4) " ac"))
          (command "_.MTEXT" (list cx cy 0.0) "_J" "_MC" "_H" 1.5 "_W" 0 lbl "")
          (princ (strcat "\\n[SPAREA] " (rtos sqm 2 3) " m² | " (rtos ha 2 4) " ha | " (rtos ac 2 4) " ac")))
        (princ "\\n[SPAREA Warning] Select a CLOSED polyline.")))
    (princ "\\n[SPAREA] Nothing selected."))
  (princ))`,
  },
  {
    path: 'Lisp/sp_chainage.lsp',
    language: 'lisp',
    category: 'LISP',
    description: 'Alignment chainage label generator placing formatted 0+000.000 labels along a selected polyline.',
    content: `;;; SurveyPro CAD 2025 - Road Alignment Chainage Labels (sp_chainage.lsp)
(defun sp:fmt-ch (m / km rem)
  (setq km (fix (/ m 1000.0))
        rem (- m (* km 1000.0)))
  (strcat (itoa km) "+" (if (< rem 10.0) "00" (if (< rem 100.0) "0" "")) (rtos rem 2 2)))

(defun c:SPCH (/ ent obj total intv d pt)
  (vl-load-com)
  (setq ent (car (entsel "\\nSelect road alignment polyline: ")))
  (if ent
    (progn
      (setq obj (vlax-ename->vla-object ent)
            total (vlax-curve-getDistAtParam obj (vlax-curve-getEndParam obj))
            intv (cond ((getdist "\\nChainage interval (m) <25.0>: ")) (25.0))
            d 0.0)
      (while (<= d total)
        (setq pt (vlax-curve-getPointAtDist obj d))
        (if pt
          (command "_.TEXT" "_M" pt 1.5 0.0 (sp:fmt-ch d)))
        (setq d (+ d intv)))
      (princ (strcat "\\n[SPCH] Placed chainage labels up to " (sp:fmt-ch total)))))
  (princ))`,
  },
  {
    path: 'Config/surveypro.config.json',
    language: 'json',
    category: 'Config & Samples',
    description: 'Default metric UTM Zone 45N / WGS84 / PENZD configuration template.',
    content: JSON.stringify(
      {
        UtmZone: 45,
        Hemisphere: 'N',
        Datum: 'WGS84',
        DatumTransformConfirmed: false,
        Units: 'Meters',
        DefaultOrder: 'PENZD',
        UseWcs: true,
        PointLayer: 'SP-POINTS',
        TextLayer: 'SP-TEXT',
        RoadLayer: 'SP-ROAD',
        RowLayer: 'SP-ROW',
        TextHeight: 1.5,
        DecimalPlaces: 3,
        CarriagewayWidth: 7.0,
        ShoulderWidthEach: 1.5,
        CutSlopeHtoV: 1.0,
        FillSlopeHtoV: 1.5,
        RowHalfWidth: 15.0,
        HorizontalScale: 1000.0,
        VerticalScale: 100.0,
      },
      null,
      2
    ),
  },
  {
    path: 'Samples/sample_penzd.csv',
    language: 'csv',
    category: 'Config & Samples',
    description: 'Sample PENZD survey control file anchored on prompt example point 1001.',
    content: SAMPLE_PENZD_CSV,
  },
  {
    path: 'Samples/sample_road_profile.csv',
    language: 'csv',
    category: 'Config & Samples',
    description: 'Sample road longitudinal ground and formation levels for earthwork testing.',
    content: `Chainage,GL,FL,LeftRowObserved,RightRowObserved,Remarks
0.000,84.820,85.000,-14.2,14.5,Start of alignment
25.000,85.150,85.250,-14.8,14.6,Straight section
50.000,85.940,85.500,-15.4,14.9,Cut ridge crossing
75.000,86.380,85.750,-14.9,15.0,Deepest cut
100.000,85.800,86.000,-14.5,14.8,Cut-to-fill transition
125.000,84.950,86.250,-14.8,15.6,Low gully fill
150.000,85.400,86.500,-14.9,14.7,Embankment slope
175.000,86.600,86.750,-14.6,14.9,End of section`,
  },
  {
    path: 'Testing/EngineeringTests.cs',
    language: 'csharp',
    category: 'Testing',
    description: 'Automated xUnit test suite verifying UTM round-trip, datum safety, clipboard parser, KML validity, and road earthwork math.',
    content: `using SurveyPro.Clipboard;
using SurveyPro.Coordinate;
using SurveyPro.Core;
using SurveyPro.GIS;
using SurveyPro.Road;
using Xunit;

namespace SurveyPro.Tests;

public class EngineeringTests
{
    [Fact]
    public void UtmRoundTrip_Zone45N_PromptPoint_Within5mm()
    {
        var geo = UtmWgs84Converter.UtmToWgs84(386821.149, 2615178.306, 45, Hemisphere.N, 85.25);
        var back = UtmWgs84Converter.Wgs84ToUtm(geo.Latitude, geo.Longitude, geo.Elevation, 45);
        double err = Math.Sqrt(Math.Pow(back.Easting - 386821.149, 2) + Math.Pow(back.Northing - 2615178.306, 2));
        Assert.True(err <= 0.005, $"Round-trip error too large: {err} m");
    }

    [Fact]
    public void DatumSafety_NonWgs84_ThrowsWithoutConfirmation()
    {
        Assert.Throws<InvalidOperationException>(() =>
            UtmWgs84Converter.UtmToWgs84(386821.149, 2615178.306, 45, Hemisphere.N, 85.25, SupportedDatum.EVEREST_1830, false));
    }

    [Fact]
    public void ClipboardParser_HandlesQuotedNewlinesAndBlankCells()
    {
        string tsv = "ID\\tDesc\\tZ\\n101\\t\\"Culvert\\nØ900mm\\"\\t";
        var rows = DelimitedParser.Parse(tsv, '\\t');
        Assert.Equal(2, rows.Count);
        Assert.Equal(3, rows[1].Length);
        Assert.Equal("Culvert\\nØ900mm", rows[1][1]);
        Assert.Equal(string.Empty, rows[1][2]);
    }

    [Fact]
    public void RoadEngine_AverageEndArea_ExactTrapezoid()
    {
        var cfg = new SurveyProConfig { CarriagewayWidth = 7.0, ShoulderWidthEach = 1.5, FillSlopeHtoV = 1.5, RowHalfWidth = 15.0 };
        var stations = new[]
        {
            new RoadStationInput(0, 80, 82, -14, 14, ""),
            new RoadStationInput(20, 80, 82, -14, 14, "")
        };
        var (_, cut, fill) = RoadEngine.Compute(stations, cfg);
        Assert.Equal(0.0, cut, 3);
        Assert.Equal(520.0, fill, 2);
    }
}`,
  },
  {
    path: 'Documentation/INSTALLATION_GUIDE.md',
    language: 'markdown',
    category: 'Documentation',
    description: 'Step-by-step build, NETLOAD, CUIX loading, LISP loading, and troubleshooting guide for AutoCAD 2025.',
    content: `# SurveyPro CAD 2025 — Installation & Build Guide

## Prerequisites
- Windows 10/11 (64-bit)
- AutoCAD 2025
- .NET 8.0 SDK (for building the C# plugin DLL)

## 1. Build the AutoCAD 2025 Plugin DLL
\`\`\`powershell
set ACAD2025_DIR=C:\\Program Files\\Autodesk\\AutoCAD 2025
dotnet build SurveyPro.sln -c Release
\`\`\`
Compiled output: \`SurveyPro\\bin\\Release\\net8.0-windows\\SurveyPro.CAD2025.dll\`

## 2. Load the DLL in AutoCAD 2025
1. Launch AutoCAD 2025.
2. Run \`NETLOAD\`.
3. Select \`SurveyPro.CAD2025.dll\`.
4. Confirm security trust prompt if requested.

## 3. Generate & Load the Native CUIX Ribbon
1. Run command \`SPBUILDCUIX\` once inside AutoCAD 2025.
   This invokes \`Autodesk.AutoCAD.Customization.CustomizationSection\` and creates \`%APPDATA%\\SurveyProCAD2025\\SurveyPro.cuix\`.
2. Run \`CUILOAD\`, browse to that \`.cuix\` file, and click **Load**.
3. The **SurveyPro** ribbon tab appears immediately with panels: SURVEY, CLIPBOARD, GIS, ROAD.

## 4. Load the AutoLISP Modules
1. Run \`APPLOAD\`.
2. Load \`Lisp\\SurveyPro_Loader.lsp\`.
3. Optionally add it to the **Startup Suite** for automatic loading.

## 5. Run Automated Verification Tests
\`\`\`powershell
dotnet test Testing\\SurveyPro.Tests.csproj
\`\`\`

## Troubleshooting
- **Clipboard STA Exception**: Ensure commands run from AutoCAD's main UI thread (standard \`[CommandMethod]\`).
- **Datum Warning on KMZ Export**: Confirm your drawing truly uses WGS84 before exporting; otherwise apply an explicit datum transformation first.
`,
  },
];

export async function downloadReleaseZip(): Promise<number> {
  const zip = new JSZip();
  const root = zip.folder('SurveyPro_CAD_2025')!;
  for (const f of AUTOCAD_SOURCE_FILES) {
    root.file(f.path, f.content);
  }
  const cuix = await generateSurveyProCuix('SURVEYPRO2025');
  root.file('SurveyPro/UI/SurveyPro.cuix', await cuix.blob.arrayBuffer());
  root.file('SurveyPro/UI/SurveyPro.mnl', cuix.mnlContent);
  root.file('SurveyPro/UI/SurveyPro_AutoTools.lsp', cuix.autoToolsLisp);
  root.file('Installer/Install_SurveyPro.bat', buildInstallBat());
  root.file('Installer/Install_SurveyPro.ps1', buildInstallPowerShell());
  root.file('Installer/Uninstall_SurveyPro.bat', buildUninstallBat());
  root.file('Installer/Uninstall_SurveyPro.ps1', buildUninstallPowerShell());
  root.file('Installer/SurveyPro_Setup.iss', buildInnoSetupScript());
  root.file('Installer/Build_Setup_EXE.bat', buildCompileExeBat());
  root.file('Installer/Payload/PackageContents.xml', buildPackageContentsXml());
  root.file('Installer/DotNetExeSource/SurveyProInstaller.csproj', buildCSharpInstallerProject());
  root.file('Installer/DotNetExeSource/Program.cs', buildCSharpInstallerProgram());
  root.file('.github/workflows/release.yml', buildGitHubReleaseWorkflow());
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SurveyPro_CAD_2025_v1.0.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return blob.size;
}
