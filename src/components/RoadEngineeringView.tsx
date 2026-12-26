import { useMemo, useState } from 'react';
import { Download, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  computeRoadDesign,
  DEFAULT_ROAD_PARAMS,
  getFormationWidth,
  ROAD_MODULES_CATALOG,
  roadReportToCsv,
  SAMPLE_ROAD_STATIONS,
} from '../engine/road';
import { formatChainage } from '../engine/survey';
import type { RoadDesignParams, RoadStation } from '../engine/types';
import { downloadTextFile } from '../utils/download';

export function RoadEngineeringView() {
  const [params, setParams] = useState<RoadDesignParams>(DEFAULT_ROAD_PARAMS);
  const [stations, setStations] = useState<RoadStation[]>(SAMPLE_ROAD_STATIONS);
  const [selectedStationIdx, setSelectedStationIdx] = useState(2); // Ch 50 cut ridge default

  const analysis = useMemo(() => computeRoadDesign(stations, params), [stations, params]);
  const formationWidth = getFormationWidth(params);
  const activeStation = analysis.computed[selectedStationIdx] ?? analysis.computed[0];

  const updateStation = (idx: number, patch: Partial<RoadStation>) => {
    setStations((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addStation = () => {
    const lastCh = stations.length > 0 ? Math.max(...stations.map((s) => s.chainage)) : 0;
    setStations((prev) => [
      ...prev,
      {
        chainage: lastCh + 25,
        groundLevel: null,
        formationLevel: null,
        leftGroundOffsetLevel: null,
        rightGroundOffsetLevel: null,
        leftRowObserved: null,
        rightRowObserved: null,
        remarks: 'New station — enter levels',
      },
    ]);
  };

  const removeStation = (idx: number) => {
    if (stations.length <= 1) return;
    setStations((prev) => prev.filter((_, i) => i !== idx));
    setSelectedStationIdx(0);
  };

  // L-Section SVG Geometry
  const lSection = useMemo(() => {
    const valid = analysis.computed.filter((s) => s.groundLevel !== null || s.formationLevel !== null);
    if (valid.length < 2) return null;
    const minCh = Math.min(...valid.map((s) => s.chainage));
    const maxCh = Math.max(...valid.map((s) => s.chainage));
    const spanCh = Math.max(1, maxCh - minCh);
    const levels = valid.flatMap((s) => [s.groundLevel, s.formationLevel].filter((v): v is number => v !== null));
    const minZ = Math.min(params.datumElevation, ...levels) - 0.5;
    const maxZ = Math.max(...levels) + 0.8;
    const spanZ = Math.max(1, maxZ - minZ);

    const w = 780;
    const h = 270;
    const padL = 56;
    const padR = 28;
    const padT = 22;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const sx = (ch: number) => padL + ((ch - minCh) / spanCh) * plotW;
    const sy = (z: number) => padT + plotH - ((z - minZ) / spanZ) * plotH;

    const glPoints = analysis.computed
      .filter((s) => s.groundLevel !== null)
      .map((s) => `${sx(s.chainage).toFixed(1)},${sy(s.groundLevel!).toFixed(1)}`)
      .join(' ');
    const flPoints = analysis.computed
      .filter((s) => s.formationLevel !== null)
      .map((s) => `${sx(s.chainage).toFixed(1)},${sy(s.formationLevel!).toFixed(1)}`)
      .join(' ');

    return { w, h, padL, padR, padT, padB, plotW, plotH, minZ, maxZ, sx, sy, glPoints, flPoints };
  }, [analysis.computed, params.datumElevation]);

  // Cross-Section SVG Geometry for selected station
  const xSection = useMemo(() => {
    if (!activeStation || activeStation.groundLevel === null || activeStation.formationLevel === null) return null;
    const gl = activeStation.groundLevel;
    const fl = activeStation.formationLevel;
    const halfB = formationWidth / 2;
    const slope = activeStation.condition === 'Cut' ? params.cutSlopeHtoV : params.fillSlopeHtoV;
    const depth = Math.max(activeStation.cutDepth, activeStation.fillDepth);
    const halfExtent = halfB + slope * depth;
    const maxOff = Math.max(params.rowHalfWidth + 2, halfExtent + 3);
    const minZ = Math.min(gl, fl) - 1.5;
    const maxZ = Math.max(gl, fl) + 1.5;

    const w = 520;
    const h = 250;
    const padL = 44;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const sx = (off: number) => padL + ((off + maxOff) / (2 * maxOff)) * (w - padL - padR);
    const sy = (z: number) => padT + (h - padT - padB) - ((z - minZ) / (maxZ - minZ)) * (h - padT - padB);

    const camberDrop = (params.carriagewayWidth / 2) * (params.crossSlopePercent / 100);
    const formPoly = `${sx(-halfExtent).toFixed(1)},${sy(gl).toFixed(1)} ${sx(-halfB).toFixed(1)},${sy(fl - camberDrop).toFixed(1)} ${sx(0).toFixed(1)},${sy(fl).toFixed(1)} ${sx(halfB).toFixed(1)},${sy(fl - camberDrop).toFixed(1)} ${sx(halfExtent).toFixed(1)},${sy(gl).toFixed(1)}`;
    return { w, h, sx, sy, gl, fl, maxOff, formPoly, padT, padB };
  }, [activeStation, formationWidth, params]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            SPLSEC · SPXSEC · SPGRAD · SPCF · SPVOL · SPROW · Metric Preliminary Design
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Road Engineering Suite (15 Tools)</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Preliminary estimate workspace — never invents missing survey levels. Verify final earthwork quantities with approved corridor design templates.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setParams(DEFAULT_ROAD_PARAMS);
              setStations(SAMPLE_ROAD_STATIONS);
              setSelectedStationIdx(2);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Sample
          </button>
          <button
            type="button"
            onClick={() => downloadTextFile('surveypro_road_earthwork.csv', roadReportToCsv(analysis.computed), 'text/csv;charset=utf-8')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export Report CSV
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Cut Volume</div>
          <div className="mt-1 text-xl font-semibold text-red-700 dark:text-red-400 font-mono tabular-nums">
            {analysis.totalCutVolume.toFixed(2)} m³
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg end-area (prelim.)</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Fill Volume</div>
          <div className="mt-1 text-xl font-semibold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
            {analysis.totalFillVolume.toFixed(2)} m³
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Formation width: {formationWidth.toFixed(1)} m</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Net Earthwork (Fill − Cut)</div>
          <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {analysis.netVolume >= 0 ? '+' : ''}{analysis.netVolume.toFixed(2)} m³
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {analysis.netVolume >= 0 ? 'Borrow required' : 'Spoil surplus'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Data / ROW Warnings</div>
          <div className="mt-1 text-xl font-semibold text-amber-700 dark:text-amber-400 font-mono tabular-nums">
            {analysis.incompleteCount + analysis.rowExceededCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {analysis.incompleteCount} missing · {analysis.rowExceededCount} ROW alerts
          </div>
        </div>
      </div>

      {/* Road Template Config */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Design Parameters (Metric)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Carriageway (m)</span>
            <input type="number" step="0.5" value={params.carriagewayWidth} onChange={(e) => setParams({ ...params, carriagewayWidth: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Shoulder/Side (m)</span>
            <input type="number" step="0.25" value={params.shoulderWidthEach} onChange={(e) => setParams({ ...params, shoulderWidthEach: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Cut Slope (H:1V)</span>
            <input type="number" step="0.25" value={params.cutSlopeHtoV} onChange={(e) => setParams({ ...params, cutSlopeHtoV: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Fill Slope (H:1V)</span>
            <input type="number" step="0.25" value={params.fillSlopeHtoV} onChange={(e) => setParams({ ...params, fillSlopeHtoV: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">ROW Half-W (m)</span>
            <input type="number" step="0.5" value={params.rowHalfWidth} onChange={(e) => setParams({ ...params, rowHalfWidth: Number(e.target.value) || 0 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">H Scale (1:X)</span>
            <input type="number" value={params.horizontalScale} onChange={(e) => setParams({ ...params, horizontalScale: Number(e.target.value) || 1000 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">V Scale (1:X)</span>
            <input type="number" value={params.verticalScale} onChange={(e) => setParams({ ...params, verticalScale: Number(e.target.value) || 100 })} className="w-full px-2.5 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
        </div>
      </section>

      {/* L-Section & Cross-Section Plots */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">L-Section Profile (GL vs FL)</h2>
            <div className="flex items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
              <span>— Ground Level (GL)</span>
              <span className="text-blue-700 dark:text-blue-400 font-medium">— Formation Level (FL)</span>
            </div>
          </div>
          {lSection ? (
            <div className="drafting-grid border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/40 dark:bg-slate-950/40 overflow-hidden">
              <svg viewBox={`0 0 ${lSection.w} ${lSection.h}`} className="w-full h-64 block">
                <line x1={lSection.padL} y1={lSection.padT + lSection.plotH} x2={lSection.w - lSection.padR} y2={lSection.padT + lSection.plotH} className="stroke-slate-500 dark:stroke-slate-500" strokeWidth="1" />
                <line x1={lSection.padL} y1={lSection.padT} x2={lSection.padL} y2={lSection.padT + lSection.plotH} className="stroke-slate-500 dark:stroke-slate-500" strokeWidth="1" />
                <text x={lSection.padL - 8} y={lSection.padT + 8} textAnchor="end" fontSize="10" className="fill-slate-600 dark:fill-slate-300" fontFamily="IBM Plex Mono">{lSection.maxZ.toFixed(1)}</text>
                <text x={lSection.padL - 8} y={lSection.padT + lSection.plotH} textAnchor="end" fontSize="10" className="fill-slate-600 dark:fill-slate-300" fontFamily="IBM Plex Mono">{lSection.minZ.toFixed(1)}</text>
                <polyline points={lSection.glPoints} fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2" strokeDasharray="5 3" />
                <polyline points={lSection.flPoints} fill="none" className="stroke-blue-700 dark:stroke-blue-400" strokeWidth="2.5" />
                {analysis.computed.map((s, idx) => (
                  <g key={`${s.chainage}-${idx}`} className="cursor-pointer" onClick={() => setSelectedStationIdx(idx)}>
                    <line x1={lSection.sx(s.chainage)} y1={lSection.padT} x2={lSection.sx(s.chainage)} y2={lSection.padT + lSection.plotH} className={idx === selectedStationIdx ? 'stroke-blue-700 dark:stroke-blue-400' : 'stroke-slate-300 dark:stroke-slate-700'} strokeWidth={idx === selectedStationIdx ? 1.5 : 0.75} />
                    {s.formationLevel !== null && (
                      <circle cx={lSection.sx(s.chainage)} cy={lSection.sy(s.formationLevel)} r={idx === selectedStationIdx ? 4.5 : 3} className="fill-blue-700 dark:fill-blue-400" />
                    )}
                    <text x={lSection.sx(s.chainage)} y={lSection.h - 14} textAnchor="middle" fontSize="9.5" className="fill-slate-600 dark:fill-slate-300" fontFamily="IBM Plex Mono">
                      {s.chainage}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-md">
              Provide at least 2 stations with valid elevations to plot the L-Section.
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cross-Section · Ch {activeStation ? formatChainage(activeStation.chainage) : '—'}
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {activeStation?.condition ?? 'Incomplete'}
            </span>
          </div>
          {xSection ? (
            <div className="drafting-grid border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/40 dark:bg-slate-950/40 overflow-hidden">
              <svg viewBox={`0 0 ${xSection.w} ${xSection.h}`} className="w-full h-64 block">
                {/* ROW Lines */}
                <line x1={xSection.sx(-params.rowHalfWidth)} y1={xSection.padT} x2={xSection.sx(-params.rowHalfWidth)} y2={xSection.h - xSection.padB} className="stroke-amber-600 dark:stroke-amber-400" strokeDasharray="4 3" strokeWidth="1.25" />
                <line x1={xSection.sx(params.rowHalfWidth)} y1={xSection.padT} x2={xSection.sx(params.rowHalfWidth)} y2={xSection.h - xSection.padB} className="stroke-amber-600 dark:stroke-amber-400" strokeDasharray="4 3" strokeWidth="1.25" />
                <text x={xSection.sx(-params.rowHalfWidth)} y={xSection.padT + 10} textAnchor="middle" fontSize="9" className="fill-amber-700 dark:fill-amber-300" fontFamily="IBM Plex Mono">L ROW</text>
                <text x={xSection.sx(params.rowHalfWidth)} y={xSection.padT + 10} textAnchor="middle" fontSize="9" className="fill-amber-700 dark:fill-amber-300" fontFamily="IBM Plex Mono">R ROW</text>
                {/* Ground line */}
                <line x1={xSection.sx(-xSection.maxOff)} y1={xSection.sy(xSection.gl)} x2={xSection.sx(xSection.maxOff)} y2={xSection.sy(xSection.gl)} className="stroke-slate-700 dark:stroke-slate-300" strokeDasharray="5 3" strokeWidth="1.75" />
                {/* Formation polygon */}
                <polygon
                  points={xSection.formPoly}
                  className={activeStation.condition === 'Cut' ? 'fill-red-700/15 stroke-red-700 dark:fill-red-500/20 dark:stroke-red-400' : 'fill-emerald-700/15 stroke-emerald-700 dark:fill-emerald-500/20 dark:stroke-emerald-400'}
                  strokeWidth="2"
                />
                {/* Centerline */}
                <line x1={xSection.sx(0)} y1={xSection.padT} x2={xSection.sx(0)} y2={xSection.h - xSection.padB} className="stroke-blue-700 dark:stroke-blue-400" strokeWidth="1" strokeDasharray="3 3" />
                <text x={xSection.sx(0)} y={xSection.h - 12} textAnchor="middle" fontSize="9.5" className="fill-blue-700 dark:fill-blue-400" fontFamily="IBM Plex Mono">CL 0.0</text>
              </svg>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-md h-64 flex items-center justify-center">
              Select a station with both Ground Level (GL) and Formation Level (FL) to render the cross-section.
            </div>
          )}
        </section>
      </div>

      {/* Editable Station Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Profile &amp; Earthwork Schedule</h2>
          <button
            type="button"
            onClick={addStation}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Station
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-medium">Ch (m)</th>
                <th className="py-2.5 px-3 font-medium">GL (m)</th>
                <th className="py-2.5 px-3 font-medium">FL (m)</th>
                <th className="py-2.5 px-3 font-medium text-right">Grade</th>
                <th className="py-2.5 px-3 font-medium">Condition</th>
                <th className="py-2.5 px-3 font-medium text-right">Cut m²</th>
                <th className="py-2.5 px-3 font-medium text-right">Fill m²</th>
                <th className="py-2.5 px-3 font-medium text-right">Cut m³</th>
                <th className="py-2.5 px-3 font-medium text-right">Fill m³</th>
                <th className="py-2.5 px-3 font-medium">ROW Check</th>
                <th className="py-2.5 px-3 font-medium w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {analysis.computed.map((s, idx) => (
                <tr
                  key={idx}
                  onClick={() => setSelectedStationIdx(idx)}
                  className={`cursor-pointer ${idx === selectedStationIdx ? 'bg-blue-50/50 dark:bg-blue-950/45' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50'}`}
                >
                  <td className="py-1.5 px-3">
                    <input
                      type="number"
                      value={s.chainage}
                      onChange={(e) => updateStation(idx, { chainage: Number(e.target.value) || 0 })}
                      className="w-16 font-mono text-xs border border-slate-200 dark:border-slate-800 rounded px-1.5 py-1 bg-white dark:bg-slate-900"
                    />
                  </td>
                  <td className="py-1.5 px-3">
                    <input
                      type="number"
                      step="0.01"
                      value={s.groundLevel ?? ''}
                      placeholder="Missing"
                      onChange={(e) => updateStation(idx, { groundLevel: e.target.value === '' ? null : Number(e.target.value) })}
                      className="w-20 font-mono text-xs border border-slate-200 dark:border-slate-800 rounded px-1.5 py-1 bg-white dark:bg-slate-900"
                    />
                  </td>
                  <td className="py-1.5 px-3">
                    <input
                      type="number"
                      step="0.01"
                      value={s.formationLevel ?? ''}
                      placeholder="Missing"
                      onChange={(e) => updateStation(idx, { formationLevel: e.target.value === '' ? null : Number(e.target.value) })}
                      className="w-20 font-mono text-xs border border-slate-200 dark:border-slate-800 rounded px-1.5 py-1 bg-white dark:bg-slate-900"
                    />
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
                    {s.gradePercent !== null ? `${s.gradePercent.toFixed(2)}%` : '—'}
                  </td>
                  <td className="py-2 px-3 font-medium whitespace-nowrap">
                    <span className={s.condition === 'Cut' ? 'text-red-700 dark:text-red-400' : s.condition === 'Fill' ? 'text-emerald-700 dark:text-emerald-400' : s.condition === 'Incomplete' ? 'text-amber-700 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400'}>
                      {s.condition}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">{s.cutAreaSqm.toFixed(2)}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">{s.fillAreaSqm.toFixed(2)}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-red-700 dark:text-red-400">{s.cutVolumeCum.toFixed(1)}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-emerald-700 dark:text-emerald-400">{s.fillVolumeCum.toFixed(1)}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span className={s.rowStatus.startsWith('Exceeds') ? 'text-amber-700 dark:text-amber-400 font-medium' : 'text-slate-600 dark:text-slate-400'}>
                      {s.rowStatus}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeStation(idx);
                      }}
                      className="text-slate-400 dark:text-slate-500 hover:text-red-700 dark:hover:text-red-400 cursor-pointer"
                      title="Remove station"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete 15 Road Tools Index */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">15 Road Engineering Tools Reference</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2 px-4 font-medium w-10">#</th>
                <th className="py-2 px-4 font-medium">Tool</th>
                <th className="py-2 px-4 font-medium">AutoCAD Cmd</th>
                <th className="py-2 px-4 font-medium">Function</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {ROAD_MODULES_CATALOG.map((m) => (
                <tr key={m.no} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-2 px-4 font-mono text-slate-400 dark:text-slate-500 tabular-nums">{String(m.no).padStart(2, '0')}</td>
                  <td className="py-2 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{m.name}</td>
                  <td className="py-2 px-4 font-mono text-blue-700 dark:text-blue-400 whitespace-nowrap">{m.cmd}</td>
                  <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{m.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
