using SurveyPro.Core;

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
}