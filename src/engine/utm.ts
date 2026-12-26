import JSZip from 'jszip';
import type { GeoCoord, Hemisphere, SupportedDatum, SurveyPoint, UtmCoord } from './types';

// WGS84 Ellipsoid Constants (NIMA TR8350.2 / EPSG:4326)
export const WGS84 = {
  a: 6378137.0, // Semi-major axis (m)
  invF: 298.257223563, // Inverse flattening
  k0: 0.9996, // UTM central meridian scale factor
  falseEasting: 500000.0,
  falseNorthingSouth: 10000000.0,
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function getCentralMeridianDeg(zone: number): number {
  if (!Number.isInteger(zone) || zone < 1 || zone > 60) {
    throw new Error(`Invalid UTM zone ${zone}. Must be an integer between 1 and 60.`);
  }
  return (zone - 1) * 6 - 180 + 3;
}

export function validateDatumForExport(datum: SupportedDatum, confirmed: boolean): void {
  if (datum !== 'WGS84' && !confirmed) {
    throw new Error(
      `Datum safety guard: Drawing datum is set to ${datum}, not WGS84. ` +
      `SurveyPro refuses to silently relabel non-WGS84 coordinates as WGS84. ` +
      `Select WGS84 or apply an explicit datum transformation first.`
    );
  }
}

export function validateUtmInput(coord: UtmCoord): string[] {
  const warnings: string[] = [];
  if (!Number.isInteger(coord.zone) || coord.zone < 1 || coord.zone > 60) {
    throw new Error(`UTM zone ${coord.zone} is out of range (1–60).`);
  }
  if (!Number.isFinite(coord.easting) || !Number.isFinite(coord.northing)) {
    throw new Error('Easting and Northing must be finite numeric values.');
  }
  if (coord.easting < 100000 || coord.easting > 900000) {
    warnings.push(`Easting ${coord.easting.toFixed(3)} m is outside standard UTM range (100,000–900,000 m).`);
  }
  if (coord.hemisphere === 'N') {
    if (coord.northing < 0 || coord.northing > 9350000) {
      warnings.push(`Northern hemisphere Northing ${coord.northing.toFixed(3)} m is outside standard range (0–9,350,000 m).`);
    }
  } else {
    if (coord.northing < 1100000 || coord.northing > 10000000) {
      warnings.push(`Southern hemisphere Northing ${coord.northing.toFixed(3)} m is outside standard range (1,100,000–10,000,000 m).`);
    }
  }
  return warnings;
}

/**
 * Inverse Transverse Mercator (UTM -> WGS84 Geographic Lon/Lat).
 * Uses high-precision Snyder / Redfearn / Krüger series expansion on WGS84 ellipsoid.
 * Accuracy: < 1 mm within standard UTM zone width.
 */
export function utmToWgs84(
  easting: number,
  northing: number,
  zone: number,
  hemisphere: Hemisphere,
  elevation = 0,
  datum: SupportedDatum = 'WGS84',
  allowNonWgs84 = false
): GeoCoord {
  validateDatumForExport(datum, allowNonWgs84);
  if (!Number.isInteger(zone) || zone < 1 || zone > 60) {
    throw new Error(`Invalid UTM zone ${zone}. Expected 1–60.`);
  }
  if (!Number.isFinite(easting) || !Number.isFinite(northing)) {
    throw new Error('Easting and Northing must be finite numbers.');
  }

  const a = WGS84.a;
  const f = 1 / WGS84.invF;
  const e2 = 2 * f - f * f;
  const ePrime2 = e2 / (1 - e2);
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const k0 = WGS84.k0;

  const x = easting - WGS84.falseEasting;
  const y = hemisphere === 'S' ? northing - WGS84.falseNorthingSouth : northing;

  const lonOriginDeg = getCentralMeridianDeg(zone);

  const M = y / k0;
  const e4 = e2 * e2;
  const e6 = e4 * e2;
  const mu =
    M /
    (a *
      (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));

  const e1_2 = e1 * e1;
  const e1_3 = e1_2 * e1;
  const e1_4 = e1_3 * e1;

  // Footpoint latitude phi1
  const phi1Rad =
    mu +
    ((3 * e1) / 2 - (27 * e1_3) / 32) * Math.sin(2 * mu) +
    ((21 * e1_2) / 16 - (55 * e1_4) / 32) * Math.sin(4 * mu) +
    ((151 * e1_3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1_4) / 512) * Math.sin(8 * mu);

  const sinPhi1 = Math.sin(phi1Rad);
  const cosPhi1 = Math.cos(phi1Rad);
  const tanPhi1 = Math.tan(phi1Rad);

  const N1 = a / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
  const T1 = tanPhi1 * tanPhi1;
  const C1 = ePrime2 * cosPhi1 * cosPhi1;
  const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
  const D = x / (N1 * k0);

  const D2 = D * D;
  const D3 = D2 * D;
  const D4 = D3 * D;
  const D5 = D4 * D;
  const D6 = D5 * D;

  const latRad =
    phi1Rad -
    ((N1 * tanPhi1) / R1) *
      (D2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ePrime2) * D4) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ePrime2 - 3 * C1 * C1) * D6) / 720);

  const lonRad =
    (D -
      ((1 + 2 * T1 + C1) * D3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ePrime2 + 24 * T1 * T1) * D5) / 120) /
    cosPhi1;

  return {
    latitude: latRad * RAD_TO_DEG,
    longitude: lonOriginDeg + lonRad * RAD_TO_DEG,
    elevation,
  };
}

/**
 * Forward Transverse Mercator (WGS84 Geographic Lon/Lat -> UTM).
 */
export function wgs84ToUtm(
  latitude: number,
  longitude: number,
  elevation = 0,
  forcedZone?: number
): UtmCoord {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Latitude and Longitude must be finite numbers.');
  }
  if (latitude < -80 || latitude > 84) {
    throw new Error(`Latitude ${latitude}° is outside standard UTM bounds (-80° to +84°).`);
  }
  if (longitude < -180 || longitude > 180) {
    throw new Error(`Longitude ${longitude}° is outside range (-180° to +180°).`);
  }

  const zone = forcedZone ?? Math.min(60, Math.max(1, Math.floor((longitude + 180) / 6) + 1));
  const hemisphere: Hemisphere = latitude >= 0 ? 'N' : 'S';
  const lonOriginDeg = getCentralMeridianDeg(zone);

  const a = WGS84.a;
  const f = 1 / WGS84.invF;
  const e2 = 2 * f - f * f;
  const ePrime2 = e2 / (1 - e2);
  const k0 = WGS84.k0;

  const latRad = latitude * DEG_TO_RAD;
  const lonRad = longitude * DEG_TO_RAD;
  const lonOriginRad = lonOriginDeg * DEG_TO_RAD;

  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const tanLat = Math.tan(latRad);

  const N = a / Math.sqrt(1 - e2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = ePrime2 * cosLat * cosLat;
  const A = cosLat * (lonRad - lonOriginRad);

  const e4 = e2 * e2;
  const e6 = e4 * e2;
  const M =
    a *
    ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latRad -
      ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * latRad) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latRad) -
      ((35 * e6) / 3072) * Math.sin(6 * latRad));

  const A2 = A * A;
  const A3 = A2 * A;
  const A4 = A3 * A;
  const A5 = A4 * A;
  const A6 = A5 * A;

  const easting =
    WGS84.falseEasting +
    k0 *
      N *
      (A +
        ((1 - T + C) * A3) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * ePrime2) * A5) / 120);

  let northing =
    k0 *
    (M +
      N *
        tanLat *
        (A2 / 2 +
          ((5 - T + 9 * C + 4 * C * C) * A4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * ePrime2) * A6) / 720));

  if (hemisphere === 'S') {
    northing += WGS84.falseNorthingSouth;
  }

  return {
    easting,
    northing,
    elevation,
    zone,
    hemisphere,
    datum: 'WGS84',
  };
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function generateKml(options: {
  documentName: string;
  points: SurveyPoint[];
  zone: number;
  hemisphere: Hemisphere;
  datum: SupportedDatum;
  includePolyline: boolean;
  includePolygon: boolean;
  allowNonWgs84?: boolean;
}): string {
  const {
    documentName,
    points,
    zone,
    hemisphere,
    datum,
    includePolyline,
    includePolygon,
    allowNonWgs84 = false,
  } = options;

  validateDatumForExport(datum, allowNonWgs84);

  if (points.length === 0) {
    throw new Error('Cannot generate KML with zero survey points.');
  }

  const converted = points.map((pt) => {
    const geo = utmToWgs84(pt.easting, pt.northing, zone, hemisphere, pt.elevation ?? 0, datum, allowNonWgs84);
    return { pt, geo };
  });

  const placemarksXml = converted
    .map(({ pt, geo }) => {
      const z = pt.elevation ?? 0;
      const desc = `Point ID: ${pt.id}\nEasting: ${pt.easting.toFixed(3)} m\nNorthing: ${pt.northing.toFixed(3)} m\nElevation: ${pt.elevation !== null ? `${pt.elevation.toFixed(3)} m` : 'N/A'}\nDescription: ${pt.description || '—'}\nUTM: ${zone}${hemisphere} (${datum})`;
      return `    <Placemark>
      <name>${escapeXml(pt.id)}${pt.description ? ` - ${escapeXml(pt.description)}` : ''}</name>
      <description><![CDATA[${desc.replaceAll('\n', '<br/>')}]]></description>
      <styleUrl>#surveyPointStyle</styleUrl>
      <Point>
        <altitudeMode>absolute</altitudeMode>
        <coordinates>${geo.longitude.toFixed(8)},${geo.latitude.toFixed(8)},${z.toFixed(3)}</coordinates>
      </Point>
    </Placemark>`;
    })
    .join('\n');

  const coordLine = converted
    .map(({ geo, pt }) => `${geo.longitude.toFixed(8)},${geo.latitude.toFixed(8)},${(pt.elevation ?? 0).toFixed(3)}`)
    .join(' ');

  let lineXml = '';
  if (includePolyline && converted.length >= 2) {
    lineXml = `    <Placemark>
      <name>${escapeXml(documentName)} - Alignment Polyline</name>
      <description>Exported from SurveyPro CAD 2025 (UTM Zone ${zone}${hemisphere})</description>
      <styleUrl>#alignmentLineStyle</styleUrl>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>${coordLine}</coordinates>
      </LineString>
    </Placemark>\n`;
  }

  let polygonXml = '';
  if (includePolygon && converted.length >= 3) {
    const first = converted[0];
    const closedLine = `${coordLine} ${first.geo.longitude.toFixed(8)},${first.geo.latitude.toFixed(8)},${(first.pt.elevation ?? 0).toFixed(3)}`;
    polygonXml = `    <Placemark>
      <name>${escapeXml(documentName)} - Boundary Polygon</name>
      <description>Closed boundary polygon exported from SurveyPro CAD 2025</description>
      <styleUrl>#boundaryPolyStyle</styleUrl>
      <Polygon>
        <tessellate>1</tessellate>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>${closedLine}</coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>\n`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(documentName)}</name>
    <description>Generated by SurveyPro CAD 2025 · Source CRS: UTM Zone ${zone}${hemisphere} / ${datum} · Target CRS: WGS84 (EPSG:4326)</description>
    <Style id="surveyPointStyle">
      <IconStyle>
        <color>ffd84e1d</color>
        <scale>1.0</scale>
        <Icon>
          <href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href>
        </Icon>
      </IconStyle>
      <LabelStyle>
        <scale>0.85</scale>
      </LabelStyle>
    </Style>
    <Style id="alignmentLineStyle">
      <LineStyle>
        <color>ffd84e1d</color>
        <width>3</width>
      </LineStyle>
    </Style>
    <Style id="boundaryPolyStyle">
      <LineStyle>
        <color>ff3d7b15</color>
        <width>2</width>
      </LineStyle>
      <PolyStyle>
        <color>403d7b15</color>
      </PolyStyle>
    </Style>
    <Folder>
      <name>Survey Points (${converted.length})</name>
${placemarksXml}
    </Folder>
${lineXml}${polygonXml}  </Document>
</kml>`;
}

export async function generateKmzBlob(kmlContent: string): Promise<Blob> {
  const zip = new JSZip();
  zip.file('doc.kml', kmlContent);
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export function formatDms(deg: number, isLat: boolean): string {
  const dir = isLat ? (deg >= 0 ? 'N' : 'S') : deg >= 0 ? 'E' : 'W';
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFloat = (abs - d) * 60;
  const m = Math.floor(mFloat);
  const s = (mFloat - m) * 60;
  return `${d}° ${String(m).padStart(2, '0')}' ${s.toFixed(4).padStart(7, '0')}" ${dir}`;
}
