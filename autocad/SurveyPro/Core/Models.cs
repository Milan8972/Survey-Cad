using System.Text.Json.Serialization;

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
);