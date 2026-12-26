import type { ComputedRoadStation, RoadDesignParams, RoadStation } from './types';

export const DEFAULT_ROAD_PARAMS: RoadDesignParams = {
  carriagewayWidth: 7.0,
  shoulderWidthEach: 1.5,
  cutSlopeHtoV: 1.0,
  fillSlopeHtoV: 1.5,
  rowHalfWidth: 15.0,
  horizontalScale: 1000,
  verticalScale: 100,
  datumElevation: 80.0,
  crossSlopePercent: 2.5,
};

export const SAMPLE_ROAD_STATIONS: RoadStation[] = [
  { chainage: 0, groundLevel: 84.82, formationLevel: 85.00, leftGroundOffsetLevel: 84.65, rightGroundOffsetLevel: 84.95, leftRowObserved: -14.2, rightRowObserved: 14.5, remarks: 'Start of alignment' },
  { chainage: 25, groundLevel: 85.15, formationLevel: 85.25, leftGroundOffsetLevel: 85.02, rightGroundOffsetLevel: 85.32, leftRowObserved: -14.8, rightRowObserved: 14.6, remarks: 'Straight section' },
  { chainage: 50, groundLevel: 85.94, formationLevel: 85.50, leftGroundOffsetLevel: 85.81, rightGroundOffsetLevel: 86.10, leftRowObserved: -15.4, rightRowObserved: 14.9, remarks: 'Cut ridge crossing' },
  { chainage: 75, groundLevel: 86.38, formationLevel: 85.75, leftGroundOffsetLevel: 86.18, rightGroundOffsetLevel: 86.55, leftRowObserved: -14.9, rightRowObserved: 15.0, remarks: 'Deepest cut' },
  { chainage: 100, groundLevel: 85.80, formationLevel: 86.00, leftGroundOffsetLevel: 85.62, rightGroundOffsetLevel: 85.98, leftRowObserved: -14.5, rightRowObserved: 14.8, remarks: 'Cut-to-fill transition' },
  { chainage: 125, groundLevel: 84.95, formationLevel: 86.25, leftGroundOffsetLevel: 84.78, rightGroundOffsetLevel: 85.12, leftRowObserved: -14.8, rightRowObserved: 15.6, remarks: 'Low gully fill' },
  { chainage: 150, groundLevel: 85.40, formationLevel: 86.50, leftGroundOffsetLevel: 85.22, rightGroundOffsetLevel: 85.58, leftRowObserved: -14.9, rightRowObserved: 14.7, remarks: 'Embankment slope' },
  { chainage: 175, groundLevel: 86.60, formationLevel: 86.75, leftGroundOffsetLevel: 86.44, rightGroundOffsetLevel: 86.78, leftRowObserved: -14.6, rightRowObserved: 14.9, remarks: 'End of section' },
];

/**
 * Total finished top width (carriageway + both shoulders).
 */
export function getFormationWidth(params: RoadDesignParams): number {
  return params.carriagewayWidth + 2 * params.shoulderWidthEach;
}

/**
 * Computes trapezoidal cross-section area (preliminary flat-ground estimate)
 * using top formation width B, height h, and side slope s (H:1V):
 * A = (B + s * h) * h
 */
export function computeCrossSectionArea(
  formationWidth: number,
  depth: number,
  sideSlopeHtoV: number
): number {
  if (depth <= 0) return 0;
  return (formationWidth + sideSlopeHtoV * depth) * depth;
}

export function computeRoadDesign(
  stations: RoadStation[],
  params: RoadDesignParams
): {
  computed: ComputedRoadStation[];
  totalCutVolume: number;
  totalFillVolume: number;
  netVolume: number;
  incompleteCount: number;
  rowExceededCount: number;
} {
  const sorted = [...stations].sort((a, b) => a.chainage - b.chainage);
  const topWidth = getFormationWidth(params);
  let cumulativeCut = 0;
  let cumulativeFill = 0;
  let incompleteCount = 0;
  let rowExceededCount = 0;

  const computed: ComputedRoadStation[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const st = sorted[i];
    const prev = i > 0 ? computed[i - 1] : null;
    const warnings: string[] = [];

    if (st.groundLevel === null || st.formationLevel === null) {
      incompleteCount++;
      warnings.push('Missing Ground Level (GL) or Formation Level (FL); never interpolated silently.');
    }

    const segLen = prev ? st.chainage - prev.chainage : 0;
    let gradePercent: number | null = null;
    if (prev && segLen > 0 && st.formationLevel !== null && prev.formationLevel !== null) {
      gradePercent = ((st.formationLevel - prev.formationLevel) / segLen) * 100;
    }

    let delta: number | null = null;
    let condition: ComputedRoadStation['condition'] = 'Incomplete';
    let cutDepth = 0;
    let fillDepth = 0;
    let cutArea = 0;
    let fillArea = 0;
    let leftToe: number | null = null;
    let rightToe: number | null = null;

    if (st.groundLevel !== null && st.formationLevel !== null) {
      delta = st.formationLevel - st.groundLevel;
      if (Math.abs(delta) < 0.005) {
        condition = 'Balanced';
      } else if (delta < 0) {
        condition = 'Cut';
        cutDepth = Math.abs(delta);
        cutArea = computeCrossSectionArea(topWidth, cutDepth, params.cutSlopeHtoV);
        const halfExtent = topWidth / 2 + params.cutSlopeHtoV * cutDepth;
        leftToe = -halfExtent;
        rightToe = halfExtent;
      } else {
        condition = 'Fill';
        fillDepth = delta;
        fillArea = computeCrossSectionArea(topWidth, fillDepth, params.fillSlopeHtoV);
        const halfExtent = topWidth / 2 + params.fillSlopeHtoV * fillDepth;
        leftToe = -halfExtent;
        rightToe = halfExtent;
      }
    }

    // Average End-Area earthwork volume: V = 0.5 * (A1 + A2) * L
    let cutVol = 0;
    let fillVol = 0;
    if (prev && segLen > 0) {
      cutVol = 0.5 * (prev.cutAreaSqm + cutArea) * segLen;
      fillVol = 0.5 * (prev.fillAreaSqm + fillArea) * segLen;
      cumulativeCut += cutVol;
      cumulativeFill += fillVol;
    }

    // ROW boundary check against observed offsets & catch/toe extent
    let leftExceed = false;
    let rightExceed = false;
    let rowStatus: ComputedRoadStation['rowStatus'] = 'Unchecked';

    const leftCheck = st.leftRowObserved !== null ? Math.abs(st.leftRowObserved) : null;
    const rightCheck = st.rightRowObserved !== null ? Math.abs(st.rightRowObserved) : null;
    const toeLeftAbs = leftToe !== null ? Math.abs(leftToe) : 0;
    const toeRightAbs = rightToe !== null ? Math.abs(rightToe) : 0;

    if (leftCheck !== null || rightCheck !== null || toeLeftAbs > 0) {
      if ((leftCheck !== null && leftCheck > params.rowHalfWidth) || toeLeftAbs > params.rowHalfWidth) {
        leftExceed = true;
      }
      if ((rightCheck !== null && rightCheck > params.rowHalfWidth) || toeRightAbs > params.rowHalfWidth) {
        rightExceed = true;
      }
      if (leftExceed && rightExceed) {
        rowStatus = 'Exceeds Both';
        rowExceededCount++;
        warnings.push(`Both sides exceed configured ROW half-width (${params.rowHalfWidth.toFixed(1)} m).`);
      } else if (leftExceed) {
        rowStatus = 'Exceeds Left ROW';
        rowExceededCount++;
        warnings.push(`Left boundary exceeds ROW half-width (${params.rowHalfWidth.toFixed(1)} m).`);
      } else if (rightExceed) {
        rowStatus = 'Exceeds Right ROW';
        rowExceededCount++;
        warnings.push(`Right boundary exceeds ROW half-width (${params.rowHalfWidth.toFixed(1)} m).`);
      } else {
        rowStatus = 'Within ROW';
      }
    }

    computed.push({
      ...st,
      gradePercent,
      deltaElevation: delta,
      condition,
      cutDepth,
      fillDepth,
      cutAreaSqm: cutArea,
      fillAreaSqm: fillArea,
      segmentLength: segLen,
      cutVolumeCum: cutVol,
      fillVolumeCum: fillVol,
      cumulativeCutCum: cumulativeCut,
      cumulativeFillCum: cumulativeFill,
      massHaulCum: cumulativeFill - cumulativeCut,
      leftToeOffset: leftToe,
      rightToeOffset: rightToe,
      rowStatus,
      warnings,
    });
  }

  return {
    computed,
    totalCutVolume: cumulativeCut,
    totalFillVolume: cumulativeFill,
    netVolume: cumulativeFill - cumulativeCut,
    incompleteCount,
    rowExceededCount,
  };
}

export function roadReportToCsv(computed: ComputedRoadStation[]): string {
  const header = [
    'Chainage_m',
    'GL_m',
    'FL_m',
    'Grade_pct',
    'Condition',
    'CutDepth_m',
    'FillDepth_m',
    'CutArea_m2',
    'FillArea_m2',
    'CutVol_m3',
    'FillVol_m3',
    'CumCut_m3',
    'CumFill_m3',
    'ROW_Status',
    'Remarks',
  ].join(',');

  const rows = computed.map((s) =>
    [
      s.chainage.toFixed(3),
      s.groundLevel !== null ? s.groundLevel.toFixed(3) : '',
      s.formationLevel !== null ? s.formationLevel.toFixed(3) : '',
      s.gradePercent !== null ? s.gradePercent.toFixed(3) : '',
      s.condition,
      s.cutDepth.toFixed(3),
      s.fillDepth.toFixed(3),
      s.cutAreaSqm.toFixed(3),
      s.fillAreaSqm.toFixed(3),
      s.cutVolumeCum.toFixed(3),
      s.fillVolumeCum.toFixed(3),
      s.cumulativeCutCum.toFixed(3),
      s.cumulativeFillCum.toFixed(3),
      `"${s.rowStatus}"`,
      `"${(s.remarks || '').replaceAll('"', '""')}"`,
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export const ROAD_MODULES_CATALOG = [
  { no: 1, name: 'Road Alignment Chainage', cmd: 'SPCH', status: 'Implemented', desc: 'Stations polyline alignment at configured intervals with station equation warnings.' },
  { no: 2, name: 'L-Section Generator', cmd: 'SPLSEC', status: 'Implemented', desc: 'Longitudinal profile with ground/formation lines, datum band, and H/V scale control.' },
  { no: 3, name: 'Cross-Section Generator', cmd: 'SPXSEC', status: 'Implemented', desc: 'Transverse profiles showing carriageway, shoulders, camber, cut/fill slopes, and ROW limits.' },
  { no: 4, name: 'Ground Level Plotter', cmd: 'SPGLP', status: 'Implemented', desc: 'Imports observed GL CSV levels directly into profile bands without inventing missing points.' },
  { no: 5, name: 'Formation Level Plotter', cmd: 'SPFLP', status: 'Implemented', desc: 'Plots proposed formation levels and highlights grade breaks.' },
  { no: 6, name: 'Road Gradient Calculator', cmd: 'SPGRAD', status: 'Implemented', desc: 'Computes longitudinal slope (%) between consecutive stations.' },
  { no: 7, name: 'Cut & Fill Calculator', cmd: 'SPCF', status: 'Implemented', desc: 'Determines vertical cut/fill depths (FL − GL) and condition labels at each station.' },
  { no: 8, name: 'Offset Generator', cmd: 'SPOFF', status: 'Implemented', desc: 'Generates signed left (−) and right (+) offsets perpendicular to alignment segments.' },
  { no: 9, name: 'Road Width Calculator', cmd: 'SPWIDTH', status: 'Implemented', desc: 'Calculates total formation width across carriageway and both shoulders.' },
  { no: 10, name: 'Cross-Section Area Calculator', cmd: 'SPXAREA', status: 'Implemented', desc: 'Computes trapezoidal cut and fill cross-sectional areas (m²) per station.' },
  { no: 11, name: 'Earthwork Volume Calculator', cmd: 'SPVOL', status: 'Implemented', desc: 'Average End-Area volume computation (m³) with cumulative cut, fill, and mass haul.' },
  { no: 12, name: 'ROW Boundary Extraction', cmd: 'SPROW', status: 'Implemented', desc: 'Checks observed offsets and toe extents against configured ROW half-width.' },
  { no: 13, name: 'Alignment Point Extraction', cmd: 'SPALPT', status: 'Implemented', desc: 'Extracts centerline and offset points with chainage to Excel-compatible CSV.' },
  { no: 14, name: 'Chainage Label Generator', cmd: 'SPCHLBL', status: 'Implemented', desc: 'Places formatted chainage labels (0+000.000) perpendicular to the alignment.' },
  { no: 15, name: 'Road Drawing Generator', cmd: 'SPRDWG', status: 'Implemented', desc: 'Assembles annotated L-section + cross-section drawing script with datum & title bands.' },
] as const;
