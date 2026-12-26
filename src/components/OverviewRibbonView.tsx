import { useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Compass,
  Download,
  FileCode2,
  FolderTree,
  Globe,
  MapPin,
  Route,
  Ruler,
  Settings,
  Table2,
  Type,
  Upload,
} from 'lucide-react';
import type { UtmSettings } from '../engine/types';

export type NavSection = 'overview' | 'survey' | 'clipboard' | 'gis' | 'road' | 'cuix' | 'installer' | 'source' | 'settings';

interface OverviewRibbonViewProps {
  settings: UtmSettings;
  pointCount: number;
  onNavigate: (section: NavSection, subTab?: string) => void;
  onDownloadZip: () => void;
}

const RIBBON_TABS = [
  {
    id: 'SURVEY',
    label: 'Survey',
    buttons: [
      { cmd: 'SPEN', label: 'EN Coord', desc: 'Display Easting, Northing, Elevation & Point ID', icon: MapPin, target: 'survey' as NavSection, sub: 'en' },
      { cmd: 'SPAREA', label: 'Area Calc', desc: 'Closed polyline area in m², ha, and acres', icon: Ruler, target: 'survey' as NavSection, sub: 'area' },
      { cmd: 'SPTEXT', label: 'Batch Text', desc: 'Place custom text & sequential numbering', icon: Type, target: 'survey' as NavSection, sub: 'text' },
      { cmd: 'SPIMP', label: 'Point Import', desc: 'Import PENZD CSV with preview & validation', icon: Upload, target: 'survey' as NavSection, sub: 'import' },
      { cmd: 'SPEXP', label: 'Point Export', desc: 'Export PENZD & polyline vertices to CSV/Excel', icon: Download, target: 'survey' as NavSection, sub: 'polyline' },
    ],
  },
  {
    id: 'CLIPBOARD',
    label: 'Clipboard',
    buttons: [
      { cmd: 'SPCLIPIN', label: 'Excel to CAD', desc: 'Read Excel clipboard & insert TABLE, MTEXT, or TEXT', icon: ClipboardList, target: 'clipboard' as NavSection, sub: '' },
      { cmd: 'SPCLIPOUT', label: 'CAD to Excel', desc: 'Extract CAD attributes into Excel-ready TSV clipboard', icon: Table2, target: 'clipboard' as NavSection, sub: '' },
    ],
  },
  {
    id: 'GIS',
    label: 'GIS',
    buttons: [
      { cmd: 'SPUTM', label: 'UTM Settings', desc: 'Configure Zone 1–60, Hemisphere, and Datum safety', icon: Compass, target: 'settings' as NavSection, sub: '' },
      { cmd: 'SPKML', label: 'KML Export', desc: 'Generate validated KML 2.2 XML with elevations', icon: Globe, target: 'gis' as NavSection, sub: '' },
      { cmd: 'SPKMZ', label: 'KMZ Export', desc: 'Build compressed KMZ archive for Google Earth Pro', icon: Download, target: 'gis' as NavSection, sub: '' },
    ],
  },
  {
    id: 'ROAD',
    label: 'Road',
    buttons: [
      { cmd: 'SPCH', label: 'Chainage', desc: 'Road alignment chainage & label generator', icon: Route, target: 'road' as NavSection, sub: '' },
      { cmd: 'SPLSEC', label: 'L-Section', desc: 'Longitudinal ground vs formation profile', icon: Route, target: 'road' as NavSection, sub: '' },
      { cmd: 'SPXSEC', label: 'Cross-Section', desc: 'Transverse template with cut/fill side slopes', icon: Ruler, target: 'road' as NavSection, sub: '' },
      { cmd: 'SPVOL', label: 'Earthwork', desc: 'Average end-area cut/fill volumes & mass haul', icon: Table2, target: 'road' as NavSection, sub: '' },
      { cmd: 'SPROW', label: 'ROW Check', desc: 'Verify observed offsets against ROW half-width', icon: MapPin, target: 'road' as NavSection, sub: '' },
    ],
  },
  {
    id: 'SETTINGS',
    label: 'Settings',
    buttons: [
      { cmd: 'SPCFG', label: 'Configuration', desc: 'Coordinate order, layers, units & text heights', icon: Settings, target: 'settings' as NavSection, sub: '' },
      { cmd: 'SPBUILDCUIX', label: 'Build CUIX', desc: 'Generate & download native OPC SurveyPro.cuix file', icon: FileCode2, target: 'cuix' as NavSection, sub: '' },
    ],
  },
];

const ARCH_MODULES = [
  { folder: 'SurveyPro/Core', role: 'DTOs, configuration schema, persistent JSON settings manager' },
  { folder: 'SurveyPro/Coordinate', role: 'WGS84 forward & inverse Transverse Mercator, datum safety guard' },
  { folder: 'SurveyPro/Survey', role: 'SPEN, SPAREA, SPTEXT, SPIMP, SPEXP, SPPLX modules' },
  { folder: 'SurveyPro/Clipboard', role: 'SPCLIPIN / SPCLIPOUT Windows STA clipboard & RFC-4180 parser' },
  { folder: 'SurveyPro/GIS', role: 'KML 2.2 XML serializer & ZipArchive KMZ packager' },
  { folder: 'SurveyPro/Road', role: '15 metric road modules: L-Section, X-Section, earthwork, ROW' },
  { folder: 'SurveyPro/Lisp', role: 'Combined bootstrap loader + standalone AutoLISP tools' },
  { folder: 'SurveyPro/UI', role: 'Native Autodesk CustomizationSection CUIX ribbon generator' },
  { folder: 'Testing', role: 'xUnit automated suite + live in-browser verification runner' },
  { folder: 'Documentation', role: 'Build, NETLOAD, CUILOAD, APPLOAD & troubleshooting guides' },
];

const PHASES = [
  { phase: 'Phase 1', title: 'Architecture & Project Setup', status: 'Complete' },
  { phase: 'Phase 2', title: 'Survey Tools & Coordinate Engine', status: 'Complete' },
  { phase: 'Phase 3', title: 'Excel Clipboard Integration', status: 'Complete' },
  { phase: 'Phase 4', title: 'UTM-to-KML/KMZ Transformation', status: 'Complete' },
  { phase: 'Phase 5', title: 'Road Engineering (15 Tools)', status: 'Complete' },
  { phase: 'Phase 6', title: 'Native CUIX Ribbon Builder', status: 'Complete' },
  { phase: 'Phase 7', title: 'Automated Verification Suite', status: 'Complete' },
  { phase: 'Phase 8', title: 'Packaging & Documentation ZIP', status: 'Complete' },
];

export function OverviewRibbonView({
  settings,
  pointCount,
  onNavigate,
  onDownloadZip,
}: OverviewRibbonViewProps) {
  const [activeRibbon, setActiveRibbon] = useState('SURVEY');
  const currentTab = RIBBON_TABS.find((t) => t.id === activeRibbon) ?? RIBBON_TABS[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            AutoCAD 2025 · Windows 10/11 64-bit · Metric · UTM Zone {settings.zone}{settings.hemisphere} ({settings.datum})
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            SurveyPro CAD 2025 Engineering Suite
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Interactive engineering workbench paired with a downloadable AutoCAD 2025 C# .NET 8 plugin, AutoLISP loader, native CUIX ribbon builder, sample datasets, and verification tests.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('source')}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inspect Source Code
          </button>
          <button
            type="button"
            onClick={onDownloadZip}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Download Release ZIP
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Loaded Survey Points</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">{pointCount}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Default order: {settings.coordinateOrder}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Projection</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
            {settings.zone}{settings.hemisphere}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Datum: {settings.datum}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Engineering Modules</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">23</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">8 Survey · 15 Road tools</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Packaged Source Files</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">14</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">C# .NET 8 · LISP · CUIX · Tests</div>
        </div>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
          <div className="flex items-center gap-1 overflow-x-auto">
            {RIBBON_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRibbon(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRibbon === tab.id
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-slate-200 dark:border-slate-800'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Interactive AutoCAD 2025 CUIX Ribbon Preview
          </span>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap gap-3">
            {currentTab.buttons.map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.cmd}
                  type="button"
                  onClick={() => onNavigate(btn.target, btn.sub)}
                  title={`${btn.cmd}: ${btn.desc}`}
                  className="group flex flex-col items-start gap-2 min-w-[144px] flex-1 max-w-[220px] p-3.5 text-left bg-slate-50 dark:bg-slate-800/70 hover:bg-blue-50/60 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-600 rounded-md transition-colors cursor-pointer"
                >
                  <div className="w-full flex items-center justify-between">
                    <Icon className="w-4 h-4 text-blue-700 dark:text-blue-400" strokeWidth={1.75} />
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 group-hover:text-blue-700">
                      {btn.cmd}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{btn.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{btn.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Phase 1 Technical Audit Report</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Workspace inspection and baseline engineering findings
          </p>

          <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex-1">
            <p>
              <strong>Existing Package Check:</strong> No pre-existing SurveyPro CAD 2025 ZIP archive was present in the workspace. A clean greenfield architecture has been created rather than inventing audit claims against missing files.
            </p>
            <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Target Runtime</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">AutoCAD 2025 (.NET 8.0-windows, x64)</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Clipboard Strategy</span>
                <span className="text-slate-900 dark:text-slate-100 text-right">C# WPF/STA Clipboard API + RFC-4180 Parser</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">CUIX Strategy</span>
                <span className="text-slate-900 dark:text-slate-100 text-right">Autodesk.AutoCAD.Customization.CustomizationSection</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Datum Safeguard</span>
                <span className="text-slate-900 dark:text-slate-100 text-right">Refuses silent non-WGS84 relabeling</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">AutoCAD Host Note</span>
                <span className="text-amber-700 dark:text-amber-400 text-right">Web runner verifies math &amp; XML; compile DLL on Windows</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">Run live math &amp; archive verification</span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              Open Test Suite <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Modular Architecture</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Independent namespaces matching AutoCAD 2025 deliverables</p>
            </div>
            <FolderTree className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            {ARCH_MODULES.map((m) => (
              <div key={m.folder} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{m.folder}</span>
                <span className="text-slate-500 dark:text-slate-400 sm:text-right">{m.role}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Delivery Phase Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-6 font-medium">Phase</th>
                <th className="py-2.5 px-4 font-medium">Scope</th>
                <th className="py-2.5 px-6 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {PHASES.map((p) => (
                <tr key={p.phase} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-6 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{p.phase}</td>
                  <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100 font-medium">{p.title}</td>
                  <td className="py-2.5 px-6 text-right text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
