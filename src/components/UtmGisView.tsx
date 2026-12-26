import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  formatDms,
  generateKmzBlob,
  generateKml,
  getCentralMeridianDeg,
  utmToWgs84,
  validateUtmInput,
} from '../engine/utm';
import type { SurveyPoint, UtmSettings } from '../engine/types';
import { copyTextToClipboard, downloadBlob, downloadTextFile } from '../utils/download';

interface UtmGisViewProps {
  points: SurveyPoint[];
  settings: UtmSettings;
  onUpdateSettings: (partial: Partial<UtmSettings>) => void;
}

export function UtmGisView({ points, settings, onUpdateSettings }: UtmGisViewProps) {
  const [docName, setDocName] = useState('SurveyPro Field Export');
  const [includePolyline, setIncludePolyline] = useState(true);
  const [includePolygon, setIncludePolygon] = useState(false);
  const [singleE, setSingleE] = useState('386821.149');
  const [singleN, setSingleN] = useState('2615178.306');
  const [singleZ, setSingleZ] = useState('85.250');
  const [copiedKml, setCopiedKml] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const centralMeridian = getCentralMeridianDeg(settings.zone);

  const singleResult = useMemo(() => {
    try {
      const e = Number(singleE);
      const n = Number(singleN);
      const z = Number(singleZ) || 0;
      const warnings = validateUtmInput({
        easting: e,
        northing: n,
        elevation: z,
        zone: settings.zone,
        hemisphere: settings.hemisphere,
        datum: settings.datum,
      });
      const geo = utmToWgs84(
        e,
        n,
        settings.zone,
        settings.hemisphere,
        z,
        settings.datum,
        settings.datumTransformConfirmed
      );
      return { geo, warnings, error: null };
    } catch (err) {
      return { geo: null, warnings: [], error: err instanceof Error ? err.message : String(err) };
    }
  }, [singleE, singleN, singleZ, settings]);

  const kmlOutput = useMemo(() => {
    try {
      const xml = generateKml({
        documentName: docName,
        points,
        zone: settings.zone,
        hemisphere: settings.hemisphere,
        datum: settings.datum,
        includePolyline,
        includePolygon,
        allowNonWgs84: settings.datumTransformConfirmed,
      });
      return { xml, error: null };
    } catch (err) {
      return { xml: '', error: err instanceof Error ? err.message : String(err) };
    }
  }, [docName, points, settings, includePolyline, includePolygon]);

  const handleDownloadKmz = async () => {
    if (!kmlOutput.xml) return;
    const blob = await generateKmzBlob(kmlOutput.xml);
    downloadBlob(`${docName.toLowerCase().replaceAll(/[^a-z0-9]+/g, '_')}.kmz`, blob);
    setExportStatus(`Generated KMZ (${blob.size.toLocaleString()} bytes) ready for Google Earth Pro.`);
    setTimeout(() => setExportStatus(null), 4000);
  };

  const handleCopyKml = async () => {
    if (!kmlOutput.xml) return;
    const ok = await copyTextToClipboard(kmlOutput.xml);
    if (ok) {
      setCopiedKml(true);
      setTimeout(() => setCopiedKml(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            SPKML · SPKMZ · WGS84 Inverse Transverse Mercator · Zone {settings.zone}{settings.hemisphere} (CM {centralMeridian}°)
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">UTM to WGS84 &amp; KML/KMZ Exporter</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Converts metric UTM coordinates to geographic longitude/latitude for Google Earth Pro with explicit datum safety checks.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!kmlOutput.xml}
            onClick={() => downloadTextFile(`${docName.toLowerCase().replaceAll(/[^a-z0-9]+/g, '_')}.kml`, kmlOutput.xml, 'application/vnd.google-earth.kml+xml')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export KML
          </button>
          <button
            type="button"
            disabled={!kmlOutput.xml}
            onClick={handleDownloadKmz}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export KMZ
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 rounded-md px-4 py-2.5 text-xs">
          {exportStatus}
        </div>
      )}

      {/* Datum Safety Notice */}
      {settings.datum !== 'WGS84' && (
        <div className="border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 rounded-lg p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
          <div className="font-semibold">Datum Safety Guard Active ({settings.datum})</div>
          <p>
            SurveyPro refuses to silently relabel non-WGS84 coordinates as WGS84. Either switch the drawing datum to WGS84 or confirm that an explicit datum transformation has been applied prior to export.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ datum: 'WGS84', datumTransformConfirmed: false })}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/80 rounded-md font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              Switch Datum to WGS84
            </button>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.datumTransformConfirmed}
                onChange={(e) => onUpdateSettings({ datumTransformConfirmed: e.target.checked })}
              />
              I confirm coordinates are transformed to WGS84
            </label>
          </div>
        </div>
      )}

      {/* Single Point Converter */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Single-Point Inverse Transformation</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">UTM Zone (1–60)</span>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.zone}
                onChange={(e) => onUpdateSettings({ zone: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Hemisphere</span>
              <select
                value={settings.hemisphere}
                onChange={(e) => onUpdateSettings({ hemisphere: e.target.value as 'N' | 'S' })}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900"
              >
                <option value="N">North (N)</option>
                <option value="S">South (S)</option>
              </select>
            </label>
            <label className="space-y-1 col-span-2 sm:col-span-1">
              <span className="text-slate-500 dark:text-slate-400">Central Meridian</span>
              <div className="px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 rounded-md text-slate-700 dark:text-slate-300">
                {centralMeridian}° {centralMeridian >= 0 ? 'E' : 'W'}
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Easting (m)</span>
              <input value={singleE} onChange={(e) => setSingleE(e.target.value)} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Northing (m)</span>
              <input value={singleN} onChange={(e) => setSingleN(e.target.value)} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Elevation (m)</span>
              <input value={singleZ} onChange={(e) => setSingleZ(e.target.value)} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
          </div>

          {singleResult.error ? (
            <div className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/45 border border-red-200 dark:border-red-800/70 rounded-md p-3">
              {singleResult.error}
            </div>
          ) : singleResult.geo && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">WGS84 Latitude</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {singleResult.geo.latitude.toFixed(8)}° ({formatDms(singleResult.geo.latitude, true)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">WGS84 Longitude</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {singleResult.geo.longitude.toFixed(8)}° ({formatDms(singleResult.geo.longitude, false)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Elevation</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">{singleResult.geo.elevation.toFixed(3)} m</span>
              </div>
              {singleResult.warnings.map((w, i) => (
                <div key={i} className="text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded px-2.5 py-1.5 mt-2">
                  Warning: {w}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Export Options */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Google Earth Pro Package Settings</h2>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400">KML Document Name</span>
            <input value={docName} onChange={(e) => setDocName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-md text-xs" />
          </label>
          <div className="flex flex-wrap gap-5 text-xs text-slate-700 dark:text-slate-300 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includePolyline} onChange={(e) => setIncludePolyline(e.target.checked)} />
              Include Alignment Polyline (LineString)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includePolygon} onChange={(e) => setIncludePolygon(e.target.checked)} />
              Include Closed Boundary Polygon
            </label>
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <div>Ellipsoid: <span className="font-mono text-slate-900 dark:text-slate-100">WGS84 (a = 6378137.0 m, 1/f = 298.257223563)</span></div>
            <div>Scale Factor: <span className="font-mono text-slate-900 dark:text-slate-100">k₀ = 0.9996 · FE = 500,000 m · FN(S) = 10,000,000 m</span></div>
            <div>Archive Layout: <span className="font-mono text-slate-900 dark:text-slate-100">KMZ (DEFLATE ZIP containing doc.kml)</span></div>
          </div>
        </section>
      </div>

      {/* Live KML Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Generated KML 2.2 XML Preview</h2>
          <button
            type="button"
            disabled={!kmlOutput.xml}
            onClick={handleCopyKml}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 disabled:opacity-50 cursor-pointer"
          >
            {copiedKml ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKml ? 'Copied' : 'Copy XML'}
          </button>
        </div>
        {kmlOutput.error ? (
          <div className="p-5 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/45">{kmlOutput.error}</div>
        ) : (
          <pre className="max-h-72 overflow-auto p-4 bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed">
            {kmlOutput.xml}
          </pre>
        )}
      </section>
    </div>
  );
}
