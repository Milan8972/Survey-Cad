using SurveyPro.Clipboard;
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
        string tsv = "ID\tDesc\tZ\n101\t\"Culvert\nØ900mm\"\t";
        var rows = DelimitedParser.Parse(tsv, '\t');
        Assert.Equal(2, rows.Count);
        Assert.Equal(3, rows[1].Length);
        Assert.Equal("Culvert\nØ900mm", rows[1][1]);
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
}