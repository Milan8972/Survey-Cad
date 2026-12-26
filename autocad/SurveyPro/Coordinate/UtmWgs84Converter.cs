using SurveyPro.Core;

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
}