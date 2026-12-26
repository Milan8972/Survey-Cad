import { parseDelimitedText } from './clipboard';
import type { CoordinateOrder, PolygonMetrics, PolylineVertexResult, SurveyPoint } from './types';

export const SAMPLE_PENZD_CSV = `P,E,N,Z,D
1001,386821.149,2615178.306,85.250,ROAD_EDGE
1002,386842.680,2615186.410,85.310,ROAD_EDGE
1003,386865.120,2615195.025,85.420,ROAD_CL
1004,386889.450,2615204.330,85.560,ROAD_CL
1005,386912.880,2615189.210,85.480,ROW_POST
1006,386898.340,2615152.760,85.190,BOUNDARY_PEG
1007,386861.210,2615140.540,85.080,BOUNDARY_PEG
1008,386830.920,2615151.990,85.120,DRAIN_INV`;

export function parseCoordinateCsv(
  rawText: string,
  order: CoordinateOrder = 'PENZD'
): { points: SurveyPoint[]; errors: string[]; duplicateIds: string[] } {
  const parsed = parseDelimitedText(rawText);
  const errors: string[] = [];
  const points: SurveyPoint[] = [];
  const seenIds = new Map<string, number>();
  const duplicateIds: string[] = [];

  if (parsed.rows.length === 0) {
    return { points: [], errors: ['Input is empty. Provide at least one coordinate row.'], duplicateIds: [] };
  }

  parsed.rows.forEach((cols, index) => {
    const trimmed = cols.map((c) => c.trim());
    if (trimmed.every((c) => c === '')) return;

    // Skip obvious header row
    if (
      index === 0 &&
      /^(p|pt|point|id|no|e|easting|x|n|northing|y)$/i.test(trimmed[0].replaceAll(/[^a-zA-Z]/g, ''))
    ) {
      return;
    }

    let id = '';
    let eastStr = '';
    let northStr = '';
    let elevStr = '';
    let desc = '';

    if (order === 'PENZD') {
      [id = '', eastStr = '', northStr = '', elevStr = '', desc = ''] = trimmed;
    } else if (order === 'PNEZD') {
      [id = '', northStr = '', eastStr = '', elevStr = '', desc = ''] = trimmed;
    } else if (order === 'ENZD') {
      id = `PT${index + 1}`;
      [eastStr = '', northStr = '', elevStr = '', desc = ''] = trimmed;
    } else {
      id = `PT${index + 1}`;
      [eastStr = '', northStr = '', elevStr = ''] = trimmed;
    }

    const e = Number(eastStr);
    const n = Number(northStr);
    const z = elevStr === '' ? null : Number(elevStr);

    if (!Number.isFinite(e) || !Number.isFinite(n)) {
      errors.push(`Line ${index + 1}: Invalid Easting/Northing values ("${eastStr}", "${northStr}").`);
      return;
    }
    if (elevStr !== '' && !Number.isFinite(z)) {
      errors.push(`Line ${index + 1}: Invalid elevation value ("${elevStr}").`);
      return;
    }

    const warnings: string[] = [];

    // Detect duplicate IDs
    const count = (seenIds.get(id) ?? 0) + 1;
    seenIds.set(id, count);
    if (count > 1) {
      warnings.push(`Duplicate Point ID "${id}"`);
      if (!duplicateIds.includes(id)) duplicateIds.push(id);
    }

    // Missing elevation warning
    if (z === null) {
      warnings.push('Missing elevation (Z)');
    }

    // Guard against accidentally swapped Easting/Northing in UTM coordinates
    if (e > 1000000 && n >= 100000 && n <= 900000) {
      warnings.push('Possible E/N swap detected (Easting > 1,000,000 m while Northing is in 100k–900k m range)');
    }

    points.push({
      id: id || `PT${index + 1}`,
      easting: e,
      northing: n,
      elevation: z,
      description: desc,
      lineNumber: index + 1,
      warnings,
    });
  });

  return { points, errors, duplicateIds };
}

export function calculatePolygonMetrics(points: { easting: number; northing: number }[]): PolygonMetrics {
  const n = points.length;
  if (n < 3) {
    return {
      areaSqm: 0,
      areaHectares: 0,
      areaAcres: 0,
      perimeter: 0,
      centroidX: n ? points.reduce((s, p) => s + p.easting, 0) / n : 0,
      centroidY: n ? points.reduce((s, p) => s + p.northing, 0) / n : 0,
      isClosed: false,
      vertexCount: n,
    };
  }

  let twiceArea = 0;
  let perimeter = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const cross = p1.easting * p2.northing - p2.easting * p1.northing;
    twiceArea += cross;
    cx += (p1.easting + p2.easting) * cross;
    cy += (p1.northing + p2.northing) * cross;
    perimeter += Math.hypot(p2.easting - p1.easting, p2.northing - p1.northing);
  }

  const areaSqm = Math.abs(twiceArea) / 2;
  const centroidX = twiceArea !== 0 ? cx / (3 * twiceArea) : points.reduce((s, p) => s + p.easting, 0) / n;
  const centroidY = twiceArea !== 0 ? cy / (3 * twiceArea) : points.reduce((s, p) => s + p.northing, 0) / n;

  return {
    areaSqm,
    areaHectares: areaSqm / 10000,
    areaAcres: areaSqm / 4046.8564224,
    perimeter,
    centroidX,
    centroidY,
    isClosed: n >= 3,
    vertexCount: n,
  };
}

export function extractPolylineVertices(points: { easting: number; northing: number; elevation: number | null }[]): PolylineVertexResult[] {
  let chainage = 0;
  return points.map((pt, i) => {
    let segLen = 0;
    let bearingDeg: number | null = null;
    if (i > 0) {
      const prev = points[i - 1];
      const dx = pt.easting - prev.easting;
      const dy = pt.northing - prev.northing;
      segLen = Math.hypot(dx, dy);
      chainage += segLen;
      // Whole-circle bearing clockwise from North (survey convention)
      let deg = (Math.atan2(dx, dy) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      bearingDeg = deg;
    }
    return {
      vertexNo: i + 1,
      x: pt.easting,
      y: pt.northing,
      z: pt.elevation ?? 0,
      segmentLength: segLen,
      chainage,
      bearingDeg,
    };
  });
}

/**
 * Signed perpendicular offset from alignment segment AB to point P.
 * Survey convention: Right of travel direction (A -> B) is POSITIVE (+),
 * Left of travel direction is NEGATIVE (-).
 */
export function computeSignedOffset(
  a: { easting: number; northing: number },
  b: { easting: number; northing: number },
  p: { easting: number; northing: number }
): { stationAlong: number; signedOffset: number } {
  const dx = b.easting - a.easting;
  const dy = b.northing - a.northing;
  const len = Math.hypot(dx, dy);
  if (len === 0) {
    throw new Error('Alignment segment length is zero.');
  }
  const apx = p.easting - a.easting;
  const apy = p.northing - a.northing;
  const stationAlong = (apx * dx + apy * dy) / len;
  // Cross product (A->B) x (A->P) is positive on the LEFT; invert for right-positive civil convention
  const cross = dx * apy - dy * apx;
  const signedOffset = -cross / len;
  return { stationAlong, signedOffset };
}

export function formatChainage(meters: number): string {
  const sign = meters < 0 ? '-' : '';
  const abs = Math.abs(meters);
  const km = Math.floor(abs / 1000);
  const rem = abs - km * 1000;
  return `${sign}${km}+${rem.toFixed(3).padStart(7, '0')}`;
}

export function pointsToPenzdCsv(points: SurveyPoint[], decimals = 3): string {
  const header = 'P,E,N,Z,D';
  const rows = points.map((p) => {
    const desc = p.description.includes(',') || p.description.includes('"')
      ? `"${p.description.replaceAll('"', '""')}"`
      : p.description;
    return [
      p.id,
      p.easting.toFixed(decimals),
      p.northing.toFixed(decimals),
      p.elevation !== null ? p.elevation.toFixed(decimals) : '',
      desc,
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

export function formatPointCoordinateLabel(
  pt: SurveyPoint,
  template: string,
  decimals: number
): string {
  return template
    .replaceAll('{P}', pt.id)
    .replaceAll('{E}', pt.easting.toFixed(decimals))
    .replaceAll('{N}', pt.northing.toFixed(decimals))
    .replaceAll('{Z}', pt.elevation !== null ? pt.elevation.toFixed(decimals) : 'N/A')
    .replaceAll('{D}', pt.description || '');
}

export function generateBatchTextScript(options: {
  points: SurveyPoint[];
  prefix: string;
  startNumber: number;
  increment: number;
  textHeight: number;
  rotationDeg: number;
  layer: string;
  style: string;
}): string {
  const { points, prefix, startNumber, increment, textHeight, rotationDeg, layer, style } = options;
  const lines = [
    `; SurveyPro CAD 2025 - Batch Text Script`,
    `-LAYER M "${layer}" `,
    `-STYLE "${style}" "" 0 1 0 N N`,
  ];
  points.forEach((pt, idx) => {
    const label = `${prefix}${startNumber + idx * increment}`;
    lines.push(`-TEXT ${pt.easting.toFixed(3)},${pt.northing.toFixed(3)} ${textHeight.toFixed(2)} ${rotationDeg.toFixed(2)} ${label}`);
  });
  return lines.join('\n');
}
