import { useEffect, useState } from 'react';
import { CheckCircle2, Moon, Play, Sun, XCircle } from 'lucide-react';
import { runAutomatedTestSuite } from '../engine/tests';
import type { CoordinateOrder, Hemisphere, SupportedDatum, TestCaseResult, UtmSettings } from '../engine/types';

interface SettingsTestsViewProps {
  settings: UtmSettings;
  onUpdateSettings: (partial: Partial<UtmSettings>) => void;
  theme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
}

export function SettingsTestsView({ settings, onUpdateSettings, theme, onThemeChange }: SettingsTestsViewProps) {
  const [results, setResults] = useState<TestCaseResult[]>([]);
  const [running, setRunning] = useState(false);

  const executeTests = async () => {
    setRunning(true);
    const r = await runAutomatedTestSuite();
    setResults(r);
    setRunning(false);
  };

  useEffect(() => {
    void executeTests();
  }, []);

  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">SPCFG · SPUTM · Persistent Local Settings &amp; Executable Verification</p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Coordinate Settings &amp; Test Suite</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure projection parameters, layer conventions, and run real in-browser verification tests matching the packaged xUnit suite.
        </p>
      </div>

      {/* Persistent Settings */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Coordinate System &amp; CAD Layer Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Matches AutoCAD <span className="font-mono">COLORTHEME</span> ({theme === 'dark' ? '0 = Dark' : '1 = Light'}) for drafting comfort</p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Light Ribbon
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-slate-950 text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Dark CAD
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">UTM Zone (1–60)</span>
            <input
              type="number"
              min={1}
              max={60}
              value={settings.zone}
              onChange={(e) => onUpdateSettings({ zone: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Hemisphere</span>
            <select
              value={settings.hemisphere}
              onChange={(e) => onUpdateSettings({ hemisphere: e.target.value as Hemisphere })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900"
            >
              <option value="N">Northern (N)</option>
              <option value="S">Southern (S)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Drawing Datum</span>
            <select
              value={settings.datum}
              onChange={(e) => onUpdateSettings({ datum: e.target.value as SupportedDatum, datumTransformConfirmed: false })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900"
            >
              <option value="WGS84">WGS84 (EPSG:4326)</option>
              <option value="NAD83">NAD83 (Requires confirm)</option>
              <option value="EVEREST_1830">Everest 1830 (Requires transform)</option>
              <option value="OTHER_LOCAL">Other / Local Grid</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Default Coordinate Order</span>
            <select
              value={settings.coordinateOrder}
              onChange={(e) => onUpdateSettings({ coordinateOrder: e.target.value as CoordinateOrder })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900"
            >
              <option value="PENZD">P,E,N,Z,D (Default)</option>
              <option value="PNEZD">P,N,E,Z,D</option>
              <option value="ENZD">E,N,Z,D</option>
              <option value="ENZ">E,N,Z</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">UCS / WCS Mode</span>
            <select
              value={settings.ucsMode}
              onChange={(e) => onUpdateSettings({ ucsMode: e.target.value as 'WCS' | 'UCS' })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900"
            >
              <option value="WCS">World Coordinate System (WCS)</option>
              <option value="UCS">User Coordinate System (UCS)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Point Layer</span>
            <input value={settings.pointLayer} onChange={(e) => onUpdateSettings({ pointLayer: e.target.value })} className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Text Layer</span>
            <input value={settings.textLayer} onChange={(e) => onUpdateSettings({ textLayer: e.target.value })} className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-500 dark:text-slate-400">Decimal Precision</span>
            <input
              type="number"
              min={1}
              max={6}
              value={settings.decimalPlaces}
              onChange={(e) => onUpdateSettings({ decimalPlaces: Math.min(6, Math.max(1, Number(e.target.value) || 3)) })}
              className="w-full px-3 py-2 font-mono border border-slate-200 dark:border-slate-800 rounded-md"
            />
          </label>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Settings are saved automatically in browser local storage. In AutoCAD 2025, SurveyPro persists matching JSON at <span className="font-mono">%APPDATA%\SurveyProCAD2025\surveypro.config.json</span>.
        </p>
      </section>

      {/* Automated Executable Test Suite */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Automated Verification Test Suite</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Actually executed in this browser session · {passedCount} / {results.length} passed · AutoCAD 2025 host GUI commands require Windows .NET 8 build
            </p>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={() => void executeTests()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 rounded-md hover:bg-blue-800 dark:hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" /> {running ? 'Running...' : 'Re-Run All Tests'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-medium">ID</th>
                <th className="py-2.5 px-4 font-medium">Test Case</th>
                <th className="py-2.5 px-4 font-medium">Input / Expected</th>
                <th className="py-2.5 px-4 font-medium">Actual Executed Output</th>
                <th className="py-2.5 px-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {results.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 align-top">
                  <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{t.id}</td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{t.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.category} · Tolerance: {t.tolerance}</div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    <div>{t.input}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Exp: {t.expected}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-800 dark:text-slate-200">{t.actual}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {t.passed ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                        <XCircle className="w-3.5 h-3.5" /> FAIL
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
