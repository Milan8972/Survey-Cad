import { type ChangeEvent, useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload } from 'lucide-react';
import {
  calculatePolygonMetrics,
  extractPolylineVertices,
  formatChainage,
  formatPointCoordinateLabel,
  generateBatchTextScript,
  parseCoordinateCsv,
  pointsToPenzdCsv,
  SAMPLE_PENZD_CSV,
} from '../engine/survey';
import type { CoordinateOrder, SurveyPoint, UtmSettings } from '../engine/types';
import { copyTextToClipboard, downloadTextFile } from '../utils/download';

interface SurveyToolsViewProps {
  rawCsv: string;
  onRawCsvChange: (val: string) => void;
  points: SurveyPoint[];
  errors: string[];
  duplicateIds: string[];
  settings: UtmSettings;
  initialSubTab?: string;
}

type SurveySubTab = 'import' | 'en' | 'area' | 'polyline' | 'text';

export function SurveyToolsView({
  rawCsv,
  onRawCsvChange,
  points,
  errors,
  duplicateIds,
  settings,
  initialSubTab,
}: SurveyToolsViewProps) {
  const validInitial: SurveySubTab =
    initialSubTab === 'en' || initialSubTab === 'area' || initialSubTab === 'polyline' || initialSubTab === 'text'
      ? initialSubTab
      : 'import';

  const [activeTab, setActiveTab] = useState<SurveySubTab>(validInitial);
  const [orderOverride, setOrderOverride] = useState<CoordinateOrder>(settings.coordinateOrder);
  const [labelTemplate, setLabelTemplate] = useState('PT:{P}  E:{E}  N:{N}  RL:{Z} ({D})');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Batch Text settings
  const [prefix, setPrefix] = useState('BP-');
  const [startNumber, setStartNumber] = useState(1);
  const [increment, setIncrement] = useState(1);
  const [textHeight, setTextHeight] = useState(settings.textHeight);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [textStyle, setTextStyle] = useState('Standard');

  const localParsed = useMemo(() => parseCoordinateCsv(rawCsv, orderOverride), [rawCsv, orderOverride]);
  const activePoints = orderOverride === settings.coordinateOrder ? points : localParsed.points;
  const activeErrors = orderOverride === settings.coordinateOrder ? errors : localParsed.errors;
  const activeDuplicates = orderOverride === settings.coordinateOrder ? duplicateIds : localParsed.duplicateIds;

  const polygonMetrics = useMemo(() => calculatePolygonMetrics(activePoints), [activePoints]);
  const polyVertices = useMemo(() => extractPolylineVertices(activePoints), [activePoints]);

  const batchScript = useMemo(
    () =>
      generateBatchTextScript({
        points: activePoints,
        prefix,
        startNumber,
        increment,
        textHeight,
        rotationDeg,
        layer: settings.textLayer,
        style: textStyle,
      }),
    [activePoints, prefix, startNumber, increment, textHeight, rotationDeg, settings.textLayer, textStyle]
  );

  // Compute SVG plot coordinates for Area & EN visual preview
  const svgPlot = useMemo(() => {
    if (activePoints.length === 0) return null;
    const xs = activePoints.map((p) => p.easting);
    const ys = activePoints.map((p) => p.northing);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const w = 640;
    const h = 340;
    const pad = 42;
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const offsetX = (w - spanX * scale) / 2;
    const offsetY = (h - spanY * scale) / 2;

    const project = (e: number, n: number) => ({
      sx: offsetX + (e - minX) * scale,
      sy: h - (offsetY + (n - minY) * scale),
    });

    const pts = activePoints.map((p) => ({ ...p, ...project(p.easting, p.northing) }));
    const centroid = project(polygonMetrics.centroidX, polygonMetrics.centroidY);
    const polyPath = pts.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ');
    return { w, h, pts, centroid, polyPath };
  }, [activePoints, polygonMetrics]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onRawCsvChange(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const handleExportVerticesCsv = () => {
    const header = 'VertexNo,X_Easting,Y_Northing,Z_Elevation,SegmentLength_m,Chainage_m,Bearing_deg';
    const rows = polyVertices.map((v) =>
      [
        v.vertexNo,
        v.x.toFixed(3),
        v.y.toFixed(3),
        v.z.toFixed(3),
        v.segmentLength.toFixed(3),
        v.chainage.toFixed(3),
        v.bearingDeg !== null ? v.bearingDeg.toFixed(4) : '',
      ].join(',')
    );
    downloadTextFile('surveypro_polyline_vertices.csv', [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">SPIMP · SPEXP · SPEN · SPAREA · SPTEXT · SPPLX</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Survey Engineering Modules</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Import and validate PENZD coordinates, inspect closed polyline areas, extract vertex chainages, and generate AutoCAD batch text scripts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md overflow-x-auto">
          {(
            [
              { id: 'import', label: 'Import / Export' },
              { id: 'en', label: 'EN Display' },
              { id: 'area', label: 'Area Calc' },
              { id: 'polyline', label: 'Vertices' },
              { id: 'text', label: 'Batch Text' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* IMPORT / EXPORT TAB */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">PENZD Coordinate Source</h2>
                <select
                  value={orderOverride}
                  onChange={(e) => setOrderOverride(e.target.value as CoordinateOrder)}
                  className="text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200"
                >
                  <option value="PENZD">P, E, N, Z, D (Default)</option>
                  <option value="PNEZD">P, N, E, Z, D</option>
                  <option value="ENZD">E, N, Z, D</option>
                  <option value="ENZ">E, N, Z</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" /> Load CSV
                  <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileUpload} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => onRawCsvChange(SAMPLE_PENZD_CSV)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Sample
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile('surveypro_points_penzd.csv', pointsToPenzdCsv(activePoints, settings.decimalPlaces), 'text/csv;charset=utf-8')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <textarea
              value={rawCsv}
              onChange={(e) => onRawCsvChange(e.target.value)}
              rows={7}
              className="w-full font-mono text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md px-3 py-2.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              placeholder="1001,386821.149,2615178.306,85.250,ROAD_EDGE"
            />

            {(activeErrors.length > 0 || activeDuplicates.length > 0) && (
              <div className="border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 rounded-md p-3 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                {activeDuplicates.length > 0 && (
                  <div>Warning: Duplicate Point ID(s) detected: <span className="font-mono">{activeDuplicates.join(', ')}</span></div>
                )}
                {activeErrors.map((err, i) => (
                  <div key={i}>Validation error: {err}</div>
                ))}
              </div>
            )}
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Validated Point Preview</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">{activePoints.length} points</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Point (P)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Easting (E)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Northing (N)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Elevation (Z)</th>
                    <th className="py-2.5 px-4 font-medium">Description (D)</th>
                    <th className="py-2.5 px-4 font-medium">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {activePoints.map((pt, idx) => (
                    <tr key={`${pt.id}-${idx}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="py-2 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">{pt.id}</td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">{pt.easting.toFixed(settings.decimalPlaces)}</td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">{pt.northing.toFixed(settings.decimalPlaces)}</td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">
                        {pt.elevation !== null ? pt.elevation.toFixed(settings.decimalPlaces) : '—'}
                      </td>
                      <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{pt.description || '—'}</td>
                      <td className="py-2 px-4 text-xs">
                        {pt.warnings.length > 0 ? (
                          <span className="text-amber-700 dark:text-amber-400">{pt.warnings.join('; ')}</span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">Valid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* EN DISPLAY TAB */}
      {activeTab === 'en' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <label className="flex-1 space-y-1 text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Custom Coordinate Format Template</span>
              <input
                value={labelTemplate}
                onChange={(e) => setLabelTemplate(e.target.value)}
                className="w-full font-mono text-xs px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50 dark:bg-slate-800/70"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Tokens: {'{P}'} Point · {'{E}'} Easting · {'{N}'} Northing · {'{Z}'} Elevation · {'{D}'} Description</span>
            </label>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  activePoints.map((p) => formatPointCoordinateLabel(p, labelTemplate, settings.decimalPlaces)).join('\n'),
                  'en'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'en' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'en' ? 'Copied Labels' : 'Copy All Labels'}
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
            {activePoints.map((p, i) => (
              <div key={`${p.id}-${i}`} className="py-2.5 flex items-center justify-between gap-4 font-mono text-xs">
                <span className="text-slate-800 dark:text-slate-200">{formatPointCoordinateLabel(p, labelTemplate, settings.decimalPlaces)}</span>
                <span className="text-slate-400 dark:text-slate-500 tabular-nums">#{i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AREA CALC TAB */}
      {activeTab === 'area' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Area (Square Metres)</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {polygonMetrics.areaSqm.toFixed(2)} m²
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Area (Hectares)</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {polygonMetrics.areaHectares.toFixed(4)} ha
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Area (Acres)</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {polygonMetrics.areaAcres.toFixed(4)} ac
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Perimeter</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {polygonMetrics.perimeter.toFixed(3)} m
              </div>
            </div>
          </div>

          {svgPlot && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Closed Polyline Boundary Plot (UTM Plan View)</h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">{polygonMetrics.vertexCount} vertices</span>
              </div>
              <div className="drafting-grid border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden bg-slate-50/40 dark:bg-slate-950/40">
                <svg viewBox={`0 0 ${svgPlot.w} ${svgPlot.h}`} className="w-full h-80 block">
                  {polygonMetrics.isClosed && (
                    <polygon
                      points={svgPlot.polyPath}
                      className="fill-blue-700/10 stroke-blue-700 dark:fill-blue-500/20 dark:stroke-blue-400"
                      strokeWidth="2"
                    />
                  )}
                  {svgPlot.pts.map((p, idx) => (
                    <g key={`${p.id}-${idx}`}>
                      <circle cx={p.sx} cy={p.sy} r="4" className="fill-slate-900 dark:fill-blue-300" />
                      <text x={p.sx + 7} y={p.sy - 6} fontSize="10" className="fill-slate-700 dark:fill-slate-200" fontFamily="IBM Plex Mono">
                        {p.id}
                      </text>
                    </g>
                  ))}
                  {polygonMetrics.isClosed && (
                    <text
                      x={svgPlot.centroid.sx}
                      y={svgPlot.centroid.sy}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      className="fill-blue-900 dark:fill-blue-200"
                      fontFamily="IBM Plex Mono"
                    >
                      {polygonMetrics.areaSqm.toFixed(1)} m²
                    </text>
                  )}
                </svg>
              </div>
            </div>
          )}
        </div>
      )}

      {/* POLYLINE VERTICES TAB */}
      {activeTab === 'polyline' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Polyline Vertex &amp; Chainage Extraction</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Cumulative chainage and whole-circle bearing clockwise from North</p>
            </div>
            <button
              type="button"
              onClick={handleExportVerticesCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Export Vertices CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Vertex</th>
                  <th className="py-2.5 px-4 font-medium text-right">X (Easting)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Y (Northing)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Z (Elev)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Seg. Length</th>
                  <th className="py-2.5 px-4 font-medium text-right">Chainage</th>
                  <th className="py-2.5 px-4 font-medium text-right">Bearing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {polyVertices.map((v) => (
                  <tr key={v.vertexNo} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                    <td className="py-2 px-4 font-mono text-slate-900 dark:text-slate-100">{v.vertexNo}</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">{v.x.toFixed(3)}</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">{v.y.toFixed(3)}</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-800 dark:text-slate-200">{v.z.toFixed(3)}</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">{v.segmentLength.toFixed(3)} m</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right font-medium text-blue-700 dark:text-blue-400">{formatChainage(v.chainage)}</td>
                    <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                      {v.bearingDeg !== null ? `${v.bearingDeg.toFixed(2)}°` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* BATCH TEXT TAB */}
      {activeTab === 'text' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Prefix</span>
              <input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Start #</span>
              <input type="number" value={startNumber} onChange={(e) => setStartNumber(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Step</span>
              <input type="number" value={increment} onChange={(e) => setIncrement(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Height (m)</span>
              <input type="number" step="0.1" value={textHeight} onChange={(e) => setTextHeight(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Rotation (°)</span>
              <input type="number" value={rotationDeg} onChange={(e) => setRotationDeg(Number(e.target.value))} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Text Style</span>
              <input value={textStyle} onChange={(e) => setTextStyle(e.target.value)} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
          </div>

          <pre className="w-full max-h-72 overflow-auto rounded-md bg-slate-900 text-slate-100 p-4 font-mono text-xs leading-relaxed">
            {batchScript}
          </pre>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(batchScript, 'text')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer"
            >
              {copiedKey === 'text' ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'text' ? 'Copied' : 'Copy Script'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('surveypro_batch_text.scr', batchScript)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download .scr
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
