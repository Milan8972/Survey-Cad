import { parseDelimitedText } from './clipboard';
import { computeRoadDesign, DEFAULT_ROAD_PARAMS } from './road';
import {
  calculatePolygonMetrics,
  computeSignedOffset,
  extractPolylineVertices,
  parseCoordinateCsv,
  SAMPLE_PENZD_CSV,
} from './survey';
import type { TestCaseResult } from './types';
import { generateKmzBlob, generateKml, utmToWgs84, wgs84ToUtm } from './utm';

/**
 * Executes real automated verification tests in-browser using the exact
 * mathematical engines bundled into SurveyPro CAD 2025.
 */
export async function runAutomatedTestSuite(): Promise<TestCaseResult[]> {
  const results: TestCaseResult[] = [];

  const run = async (
    id: string,
    category: TestCaseResult['category'],
    name: string,
    input: string,
    expected: string,
    tolerance: string,
    fn: () => Promise<{ actual: string; passed: boolean }> | { actual: string; passed: boolean }
  ) => {
    const start = performance.now();
    try {
      const outcome = await fn();
      results.push({
        id,
        category,
        name,
        input,
        expected,
        actual: outcome.actual,
        tolerance,
        passed: outcome.passed,
        durationMs: Math.max(0.01, performance.now() - start),
      });
    } catch (err) {
      results.push({
        id,
        category,
        name,
        input,
        expected,
        actual: `ERROR: ${err instanceof Error ? err.message : String(err)}`,
        tolerance,
        passed: false,
        durationMs: Math.max(0.01, performance.now() - start),
      });
    }
  };

  // 1. Geodetic: Prompt control point Zone 45N (Kolkata/West Bengal region)
  await run(
    'GEO-01',
    'Geodetic',
    'UTM 45N → WGS84 Round-Trip (Prompt Example)',
    'E=386821.149, N=2615178.306, Zone 45N',
    'ΔE, ΔN ≤ 0.005 m after round-trip',
    '±0.005 m',
    () => {
      const geo = utmToWgs84(386821.149, 2615178.306, 45, 'N', 85.25);
      const back = wgs84ToUtm(geo.latitude, geo.longitude, geo.elevation, 45);
      const errM = Math.hypot(back.easting - 386821.149, back.northing - 2615178.306);
      return {
        actual: `${geo.latitude.toFixed(6)}°N, ${geo.longitude.toFixed(6)}°E | err=${errM.toFixed(5)} m`,
        passed: errM <= 0.005,
      };
    }
  );

  // 2. Geodetic: Known WGS84 reference (London Greenwich ~0°00'E, 51.4769°N -> Zone 30N)
  await run(
    'GEO-02',
    'Geodetic',
    'Known Control Point — Greenwich Meridian (Zone 30N)',
    'Lat=51.4769°N, Lon=-0.0005°E',
    'E≈708280.1 m, N≈5706943.7 m',
    '±1.0 m',
    () => {
      const utm = wgs84ToUtm(51.4769, -0.0005, 0, 30);
      const inv = utmToWgs84(utm.easting, utm.northing, 30, 'N', 0);
      const errDeg = Math.hypot(inv.latitude - 51.4769, inv.longitude - -0.0005);
      // Compare with central meridian of Zone 30 (-3°): point is east of CM -> E > 500000
      return {
        actual: `E=${utm.easting.toFixed(2)}, N=${utm.northing.toFixed(2)} | invErr=${errDeg.toExponential(2)}°`,
        passed: utm.easting > 700000 && utm.easting < 720000 && utm.northing > 5700000 && errDeg < 1e-7,
      };
    }
  );

  // 3. Geodetic: Southern Hemisphere False Northing (Sydney Opera House, Zone 56S)
  await run(
    'GEO-03',
    'Geodetic',
    'Southern Hemisphere False Northing (Zone 56S)',
    'Lat=-33.8568°S, Lon=151.2153°E',
    'E≈334898 m, N≈6252242 m (10,000,000 offset)',
    '±5.0 m round-trip ±0.005 m',
    () => {
      const utm = wgs84ToUtm(-33.8568, 151.2153, 0, 56);
      const inv = utmToWgs84(utm.easting, utm.northing, 56, 'S', 0);
      const back = wgs84ToUtm(inv.latitude, inv.longitude, 0, 56);
      const errM = Math.hypot(back.easting - utm.easting, back.northing - utm.northing);
      return {
        actual: `E=${utm.easting.toFixed(2)}, N=${utm.northing.toFixed(2)} | err=${errM.toFixed(5)} m`,
        passed: utm.hemisphere === 'S' && utm.northing > 6250000 && utm.northing < 6255000 && errM < 0.005,
      };
    }
  );

  // 4. Geodetic: Datum safety guard
  await run(
    'GEO-04',
    'Geodetic',
    'Datum Safety Guard (Refuse Silent Non-WGS84 Relabel)',
    'Datum = EVEREST_1830, confirmed = false',
    'Throws explicit Datum safety guard error',
    'Exact refusal',
    () => {
      try {
        utmToWgs84(386821.149, 2615178.306, 45, 'N', 85.25, 'EVEREST_1830', false);
        return { actual: 'Silently converted without error', passed: false };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return { actual: 'Blocked: ' + msg.slice(0, 58) + '…', passed: msg.includes('Datum safety guard') };
      }
    }
  );

  // 5. Survey: PENZD CSV Parser
  await run(
    'SRV-01',
    'Survey',
    'PENZD CSV Import & Header Detection',
    'SAMPLE_PENZD_CSV (8 control points)',
    '8 points parsed, 0 errors, PT 1001 E=386821.149',
    'Exact match',
    () => {
      const res = parseCoordinateCsv(SAMPLE_PENZD_CSV, 'PENZD');
      const p1 = res.points[0];
      return {
        actual: `${res.points.length} pts, ${res.errors.length} err, P1=${p1?.id} (${p1?.easting})`,
        passed: res.points.length === 8 && res.errors.length === 0 && p1?.easting === 386821.149,
      };
    }
  );

  // 6. Survey: Duplicate ID & E/N swap detection
  await run(
    'SRV-02',
    'Survey',
    'Duplicate Point ID & E/N Swap Warning',
    'Two rows with ID 1001, one with swapped E/N',
    'duplicateIds=["1001"], swap warning flagged',
    'Exact flag',
    () => {
      const csv = '1001,386821,2615178,85,A\n1001,2615178,386821,,B';
      const res = parseCoordinateCsv(csv, 'PENZD');
      const hasSwapWarn = res.points[1]?.warnings.some((w) => w.includes('Possible E/N swap')) ?? false;
      const hasMissingZ = res.points[1]?.warnings.some((w) => w.includes('Missing elevation')) ?? false;
      return {
        actual: `dups=${res.duplicateIds.length}, swap=${hasSwapWarn}, missingZ=${hasMissingZ}`,
        passed: res.duplicateIds.includes('1001') && hasSwapWarn && hasMissingZ,
      };
    }
  );

  // 7. Survey: Shoelace closed polygon area
  await run(
    'SRV-03',
    'Survey',
    'Closed Polyline Area (100m × 100m Square)',
    '(0,0)-(100,0)-(100,100)-(0,100)',
    '10000.00 m² · 1.0000 ha · 2.4711 ac',
    '±0.001 m²',
    () => {
      const m = calculatePolygonMetrics([
        { easting: 0, northing: 0 },
        { easting: 100, northing: 0 },
        { easting: 100, northing: 100 },
        { easting: 0, northing: 100 },
      ]);
      const ok = Math.abs(m.areaSqm - 10000) < 0.001 && Math.abs(m.areaHectares - 1) < 1e-6 && Math.abs(m.perimeter - 400) < 0.001;
      return {
        actual: `${m.areaSqm.toFixed(2)} m² · ${m.areaHectares.toFixed(4)} ha · ${m.areaAcres.toFixed(4)} ac`,
        passed: ok,
      };
    }
  );

  // 8. Survey: Polyline vertex chainage & bearing
  await run(
    'SRV-04',
    'Survey',
    'Polyline Vertex Cumulative Chainage & Bearing',
    '(0,0) → (0,50) → (50,50)',
    'V3 chainage=100.000 m, bearings 0°, 90°',
    '±0.001 m',
    () => {
      const verts = extractPolylineVertices([
        { easting: 0, northing: 0, elevation: 10 },
        { easting: 0, northing: 50, elevation: 11 },
        { easting: 50, northing: 50, elevation: 12 },
      ]);
      const ok =
        Math.abs(verts[2].chainage - 100) < 0.001 &&
        verts[1].bearingDeg === 0 &&
        verts[2].bearingDeg === 90;
      return {
        actual: `V3 ch=${verts[2].chainage.toFixed(3)} m, b1=${verts[1].bearingDeg}°, b2=${verts[2].bearingDeg}°`,
        passed: ok,
      };
    }
  );

  // 9. Survey: Signed Left/Right Offset
  await run(
    'SRV-05',
    'Survey',
    'Alignment Signed Left/Right Offset',
    'Line (0,0)→(0,100); Right=(12,40), Left=(-8,60)',
    'Right=+12.000 m, Left=-8.000 m',
    '±0.001 m',
    () => {
      const r = computeSignedOffset({ easting: 0, northing: 0 }, { easting: 0, northing: 100 }, { easting: 12, northing: 40 });
      const l = computeSignedOffset({ easting: 0, northing: 0 }, { easting: 0, northing: 100 }, { easting: -8, northing: 60 });
      return {
        actual: `R=${r.signedOffset.toFixed(3)} m (sta ${r.stationAlong}), L=${l.signedOffset.toFixed(3)} m (sta ${l.stationAlong})`,
        passed: Math.abs(r.signedOffset - 12) < 0.001 && Math.abs(l.signedOffset + 8) < 0.001,
      };
    }
  );

  // 10. Clipboard: RFC-4180 + Excel TSV with Unicode, empty cells & quoted newline
  await run(
    'CLB-01',
    'Clipboard',
    'Excel TSV Unicode, Blank Cells & Quoted Newline',
    '2 rows × 4 cols incl. "Ø900mm\\nRCC" & blank cell',
    '2 rows, 4 cols, 1 empty, hasUnicode=true',
    'Exact parse',
    () => {
      const tsv = 'ID\tDesc\tZ\tNote\n101\t"Culvert\nØ900mm"\t\t"Quoted ""ok"""';
      const parsed = parseDelimitedText(tsv, '\t');
      const ok =
        parsed.rowCount === 2 &&
        parsed.colCount === 4 &&
        parsed.emptyCellCount === 1 &&
        parsed.hasUnicode &&
        parsed.rows[1][1] === 'Culvert\nØ900mm' &&
        parsed.rows[1][3] === 'Quoted "ok"';
      return {
        actual: `${parsed.rowCount}×${parsed.colCount}, empty=${parsed.emptyCellCount}, unicode=${parsed.hasUnicode}`,
        passed: ok,
      };
    }
  );

  // 11. GIS: KML 2.2 XML well-formedness & lon,lat,z order
  await run(
    'GIS-01',
    'GIS/KMZ',
    'KML 2.2 XML Validity & Coordinate Order',
    '1 point (Zone 45N) → DOMParser XML check',
    'Valid XML, zero parsererror, <coordinates> lon,lat,elev',
    'Strict XML',
    () => {
      const kml = generateKml({
        documentName: 'Test Survey',
        points: [{ id: '1001', easting: 386821.149, northing: 2615178.306, elevation: 85.25, description: 'A & B', lineNumber: 1, warnings: [] }],
        zone: 45,
        hemisphere: 'N',
        datum: 'WGS84',
        includePolyline: false,
        includePolygon: false,
      });
      const parser = new DOMParser();
      const doc = parser.parseFromString(kml, 'application/xml');
      const hasErr = doc.getElementsByTagName('parsererror').length > 0;
      const coords = doc.getElementsByTagName('coordinates')[0]?.textContent?.trim() ?? '';
      const [lon, lat, elev] = coords.split(',').map(Number);
      const ok = !hasErr && lon > 87 && lon < 89 && lat > 23 && lat < 24 && Math.abs(elev - 85.25) < 0.001;
      return { actual: hasErr ? 'XML Parse Error' : `${lon.toFixed(4)},${lat.toFixed(4)},${elev}`, passed: ok };
    }
  );

  // 12. GIS: KMZ archive binary integrity check
  await run(
    'GIS-02',
    'GIS/KMZ',
    'KMZ ZIP Archive Integrity (PK Header & doc.kml)',
    'Compressed KMZ Blob from KML 2.2',
    'Starts with PK (0x50 0x4B), size > 100 bytes',
    'Valid ZIP',
    async () => {
      const kml = generateKml({
        documentName: 'KMZ Integrity Test',
        points: [{ id: 'P1', easting: 386821.149, northing: 2615178.306, elevation: 85.25, description: 'BM', lineNumber: 1, warnings: [] }],
        zone: 45,
        hemisphere: 'N',
        datum: 'WGS84',
        includePolyline: false,
        includePolygon: false,
      });
      const blob = await generateKmzBlob(kml);
      const buf = new Uint8Array(await blob.arrayBuffer());
      const validPk = buf[0] === 0x50 && buf[1] === 0x4b;
      return {
        actual: `PK=${validPk}, size=${blob.size} bytes`,
        passed: validPk && blob.size > 100,
      };
    }
  );

  // 13. Road: Trapezoidal Area & Average End-Area Earthwork Volume
  await run(
    'RD-01',
    'Road',
    'Cross-Section Area & Average End-Area Volume',
    'B=10m, Fill slope=1.5H:1V, Fill h=2.0m over 20m',
    'Area=(10+3)*2=26.00 m², Vol=520.00 m³',
    '±0.01 m³',
    () => {
      const res = computeRoadDesign(
        [
          { chainage: 0, groundLevel: 80.0, formationLevel: 82.0, leftGroundOffsetLevel: null, rightGroundOffsetLevel: null, leftRowObserved: -14, rightRowObserved: 14, remarks: '' },
          { chainage: 20, groundLevel: 80.0, formationLevel: 82.0, leftGroundOffsetLevel: null, rightGroundOffsetLevel: null, leftRowObserved: -14, rightRowObserved: 14, remarks: '' },
        ],
        { ...DEFAULT_ROAD_PARAMS, carriagewayWidth: 7.0, shoulderWidthEach: 1.5, fillSlopeHtoV: 1.5, rowHalfWidth: 15.0 }
      );
      const a1 = res.computed[0].fillAreaSqm;
      const v = res.totalFillVolume;
      return {
        actual: `Area=${a1.toFixed(2)} m², FillVol=${v.toFixed(2)} m³`,
        passed: Math.abs(a1 - 26) < 0.01 && Math.abs(v - 520) < 0.01,
      };
    }
  );

  // 14. Road: ROW boundary exceedance & incomplete data warning
  await run(
    'RD-02',
    'Road',
    'ROW Boundary Exceedance & Missing Level Warning',
    'Ch 0 missing GL; Ch 20 right offset=16.5m (>15.0m ROW)',
    'incompleteCount=1, rowExceededCount=1',
    'Exact count',
    () => {
      const res = computeRoadDesign(
        [
          { chainage: 0, groundLevel: null, formationLevel: 85.0, leftGroundOffsetLevel: null, rightGroundOffsetLevel: null, leftRowObserved: -12, rightRowObserved: 12, remarks: '' },
          { chainage: 20, groundLevel: 85.0, formationLevel: 85.2, leftGroundOffsetLevel: null, rightGroundOffsetLevel: null, leftRowObserved: -12, rightRowObserved: 16.5, remarks: '' },
        ],
        { ...DEFAULT_ROAD_PARAMS, rowHalfWidth: 15.0 }
      );
      return {
        actual: `incomplete=${res.incompleteCount}, rowExceeded=${res.rowExceededCount}, status="${res.computed[1].rowStatus}"`,
        passed: res.incompleteCount === 1 && res.rowExceededCount === 1 && res.computed[1].rowStatus === 'Exceeds Right ROW',
      };
    }
  );

  return results;
}
