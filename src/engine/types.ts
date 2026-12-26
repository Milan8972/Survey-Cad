export type Hemisphere = 'N' | 'S';

export type SupportedDatum = 'WGS84' | 'NAD83' | 'EVEREST_1830' | 'OTHER_LOCAL';

export type CoordinateOrder = 'PENZD' | 'PNEZD' | 'ENZD' | 'ENZ';

export interface SurveyPoint {
  id: string;
  easting: number;
  northing: number;
  elevation: number | null;
  description: string;
  lineNumber: number;
  warnings: string[];
}

export interface UtmSettings {
  zone: number;
  hemisphere: Hemisphere;
  datum: SupportedDatum;
  units: 'Meters';
  coordinateOrder: CoordinateOrder;
  ucsMode: 'WCS' | 'UCS';
  pointLayer: string;
  textLayer: string;
  roadLayer: string;
  rowLayer: string;
  textHeight: number;
  decimalPlaces: number;
  datumTransformConfirmed: boolean;
}

export interface UtmCoord {
  easting: number;
  northing: number;
  elevation: number;
  zone: number;
  hemisphere: Hemisphere;
  datum: SupportedDatum;
}

export interface GeoCoord {
  longitude: number;
  latitude: number;
  elevation: number;
}

export interface PolylineVertexResult {
  vertexNo: number;
  x: number;
  y: number;
  z: number;
  segmentLength: number;
  chainage: number;
  bearingDeg: number | null;
}

export interface PolygonMetrics {
  areaSqm: number;
  areaHectares: number;
  areaAcres: number;
  perimeter: number;
  centroidX: number;
  centroidY: number;
  isClosed: boolean;
  vertexCount: number;
}

export interface ParsedTable {
  rows: string[][];
  rowCount: number;
  colCount: number;
  emptyCellCount: number;
  delimiter: '\t' | ',' | ';';
  warnings: string[];
  hasUnicode: boolean;
}

export interface RoadDesignParams {
  carriagewayWidth: number; // total meters (e.g., 7.0)
  shoulderWidthEach: number; // meters per side (e.g., 1.5)
  cutSlopeHtoV: number; // e.g., 1.0 means 1H:1V
  fillSlopeHtoV: number; // e.g., 1.5 means 1.5H:1V
  rowHalfWidth: number; // meters from centerline (e.g., 15.0)
  horizontalScale: number; // e.g., 1000 for 1:1000
  verticalScale: number; // e.g., 100 for 1:100
  datumElevation: number; // meters
  crossSlopePercent: number; // camber % (e.g., 2.5)
}

export interface RoadStation {
  chainage: number;
  groundLevel: number | null;
  formationLevel: number | null;
  leftGroundOffsetLevel: number | null;
  rightGroundOffsetLevel: number | null;
  leftRowObserved: number | null;
  rightRowObserved: number | null;
  remarks: string;
}

export interface ComputedRoadStation extends RoadStation {
  gradePercent: number | null;
  deltaElevation: number | null; // FL - GL (positive = Fill, negative = Cut)
  condition: 'Cut' | 'Fill' | 'Balanced' | 'Incomplete';
  cutDepth: number;
  fillDepth: number;
  cutAreaSqm: number;
  fillAreaSqm: number;
  segmentLength: number;
  cutVolumeCum: number;
  fillVolumeCum: number;
  cumulativeCutCum: number;
  cumulativeFillCum: number;
  massHaulCum: number;
  leftToeOffset: number | null;
  rightToeOffset: number | null;
  rowStatus: 'Within ROW' | 'Exceeds Left ROW' | 'Exceeds Right ROW' | 'Exceeds Both' | 'Unchecked';
  warnings: string[];
}

export interface TestCaseResult {
  id: string;
  category: 'Geodetic' | 'Survey' | 'Clipboard' | 'GIS/KMZ' | 'Road';
  name: string;
  input: string;
  expected: string;
  actual: string;
  tolerance: string;
  passed: boolean;
  durationMs: number;
}

export interface SourceFile {
  path: string;
  language: 'csharp' | 'lisp' | 'xml' | 'json' | 'csv' | 'markdown';
  category: 'Core' | 'Coordinate' | 'Clipboard' | 'GIS' | 'Survey' | 'Road' | 'LISP' | 'UI & CUIX' | 'Config & Samples' | 'Testing' | 'Documentation';
  description: string;
  content: string;
}
