using System.IO;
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
        sb.AppendLine("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        sb.AppendLine("<kml xmlns=\"http://www.opengis.net/kml/2.2\">");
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
}