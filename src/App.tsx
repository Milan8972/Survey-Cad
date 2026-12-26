/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Compass,
  Download,
  FileArchive,
  FileCode2,
  Globe,
  HardDriveDownload,
  LayoutGrid,
  Menu,
  Route,
  Settings,
  X,
} from 'lucide-react';
import { ClipboardView } from './components/ClipboardView';
import { CuixStudioView } from './components/CuixStudioView';
import { InstallerView } from './components/InstallerView';
import { type NavSection, OverviewRibbonView } from './components/OverviewRibbonView';
import { RoadEngineeringView } from './components/RoadEngineeringView';
import { SettingsTestsView } from './components/SettingsTestsView';
import { SourceBundleView } from './components/SourceBundleView';
import { SurveyToolsView } from './components/SurveyToolsView';
import { UtmGisView } from './components/UtmGisView';
import { downloadReleaseZip } from './data/autocadSourceBundle';
import { parseCoordinateCsv, SAMPLE_PENZD_CSV } from './engine/survey';
import type { UtmSettings } from './engine/types';

const STORAGE_KEY = 'surveypro_cad_2025_settings_v1';

const DEFAULT_SETTINGS: UtmSettings = {
  zone: 45,
  hemisphere: 'N',
  datum: 'WGS84',
  units: 'Meters',
  coordinateOrder: 'PENZD',
  ucsMode: 'WCS',
  pointLayer: 'SP-POINTS',
  textLayer: 'SP-TEXT',
  roadLayer: 'SP-ROAD',
  rowLayer: 'SP-ROW',
  textHeight: 1.5,
  decimalPlaces: 3,
  datumTransformConfirmed: false,
};

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview & Ribbon', icon: LayoutGrid },
  { id: 'survey', label: 'Survey Modules', icon: Compass },
  { id: 'clipboard', label: 'Excel Clipboard', icon: ClipboardList },
  { id: 'gis', label: 'UTM & KMZ Export', icon: Globe },
  { id: 'road', label: 'Road Engineering', icon: Route },
  { id: 'cuix', label: 'CUIX Generator', icon: FileArchive },
  { id: 'installer', label: 'Installer & EXE', icon: HardDriveDownload },
  { id: 'source', label: 'Source Code & ZIP', icon: FileCode2 },
  { id: 'settings', label: 'Settings & Tests', icon: Settings },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('installer');
  const [surveySubTab, setSurveySubTab] = useState<string>('import');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [rawCsv, setRawCsv] = useState(SAMPLE_PENZD_CSV);
  const [zipMessage, setZipMessage] = useState<string | null>(null);

  const [settings, setSettings] = useState<UtmSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage access errors
    }
  }, [settings]);

  const parsedPoints = useMemo(
    () => parseCoordinateCsv(rawCsv, settings.coordinateOrder),
    [rawCsv, settings.coordinateOrder]
  );

  const handleUpdateSettings = (partial: Partial<UtmSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const handleNavigate = (section: NavSection, subTab?: string) => {
    setActiveSection(section);
    if (section === 'survey' && subTab) setSurveySubTab(subTab);
    setMobileMenuOpen(false);
  };

  const handleDownloadZip = async () => {
    const bytes = await downloadReleaseZip();
    setZipMessage(`Downloaded SurveyPro_CAD_2025_v1.0.zip (${bytes.toLocaleString()} bytes) with C# .NET 8 solution, AutoLISP loader, CUIX builder, sample CSVs, and xUnit tests.`);
    setTimeout(() => setZipMessage(null), 5000);
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 flex items-center border-b border-slate-200">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            SurveyPro CAD
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
          <div className="font-mono text-slate-700">
            UTM {settings.zone}{settings.hemisphere} · {settings.datum}
          </div>
          <div>{parsedPoints.points.length} active survey points · {settings.coordinateOrder}</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold tracking-tight text-slate-900">SurveyPro CAD</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-md ${
                      active ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">SurveyPro CAD 2025</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate whitespace-nowrap">{activeNav.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadZip()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download ZIP
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-7">
          {zipMessage && activeSection !== 'source' && (
            <div className="mb-6 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-md px-4 py-2.5 text-xs">
              {zipMessage}
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewRibbonView
              settings={settings}
              pointCount={parsedPoints.points.length}
              onNavigate={handleNavigate}
              onDownloadZip={() => void handleDownloadZip()}
            />
          )}

          {activeSection === 'survey' && (
            <SurveyToolsView
              rawCsv={rawCsv}
              onRawCsvChange={setRawCsv}
              points={parsedPoints.points}
              errors={parsedPoints.errors}
              duplicateIds={parsedPoints.duplicateIds}
              settings={settings}
              initialSubTab={surveySubTab}
            />
          )}

          {activeSection === 'clipboard' && (
            <ClipboardView points={parsedPoints.points} defaultLayer={settings.textLayer} />
          )}

          {activeSection === 'gis' && (
            <UtmGisView
              points={parsedPoints.points}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeSection === 'road' && <RoadEngineeringView />}

          {activeSection === 'cuix' && <CuixStudioView />}

          {activeSection === 'installer' && <InstallerView />}

          {activeSection === 'source' && (
            <SourceBundleView onDownloadZip={() => void handleDownloadZip()} zipMessage={zipMessage} />
          )}

          {activeSection === 'settings' && (
            <SettingsTestsView settings={settings} onUpdateSettings={handleUpdateSettings} />
          )}
        </main>
      </div>
    </div>
  );
}
