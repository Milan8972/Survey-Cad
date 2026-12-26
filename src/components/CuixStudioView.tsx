import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, FileArchive, XCircle } from 'lucide-react';
import {
  CUIX_COMMANDS,
  CUIX_PANEL_ORDER,
  type GeneratedCuixResult,
  generateCuiloadBundleZip,
  generateSurveyProCuix,
} from '../engine/cuixGenerator';
import { copyTextToClipboard, downloadBlob } from '../utils/download';

const MENU_LABELS: Record<(typeof CUIX_PANEL_ORDER)[number], string> = {
  SURVEY: 'Survey Tools',
  CLIPBOARD: 'Excel Clipboard',
  GIS: 'GIS / KML / KMZ',
  ROAD: 'Road Engineering',
  SETTINGS: 'Settings & Help',
};

export function CuixStudioView() {
  const [menuGroupName, setMenuGroupName] = useState('SURVEYPRO2025');
  const [cuix, setCuix] = useState<GeneratedCuixResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string>('SurveyPro.mnl');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const buildPackage = async (groupName: string) => {
    setGenerating(true);
    try {
      const result = await generateSurveyProCuix(groupName);
      setCuix(result);
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    void buildPackage(menuGroupName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDownloadCuix = async () => {
    setGenerating(true);
    try {
      const result = await generateSurveyProCuix(menuGroupName);
      setCuix(result);
      downloadBlob('SurveyPro.cuix', result.blob);
      setStatusMsg(
        `Downloaded SurveyPro.cuix (${result.sizeBytes.toLocaleString()} bytes) with Ribbon + MenuBar + ${result.iconCount} PNG icons.`
      );
      setTimeout(() => setStatusMsg(null), 5000);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadBundle = async () => {
    setGenerating(true);
    try {
      const bundle = await generateCuiloadBundleZip(menuGroupName);
      downloadBlob('SurveyPro_CUILOAD_Bundle.zip', bundle.blob);
      setStatusMsg(
        `Downloaded SurveyPro_CUILOAD_Bundle.zip (${bundle.sizeBytes.toLocaleString()} bytes) — extract and run CUILOAD on SurveyPro.cuix to auto-load Ribbon, MenuBar & LISP tools.`
      );
      setTimeout(() => setStatusMsg(null), 6000);
    } finally {
      setGenerating(false);
    }
  };

  const inspectorFiles: Record<string, string> = cuix
    ? {
        'SurveyPro.mnl': cuix.mnlContent,
        'SurveyPro_AutoTools.lsp': cuix.autoToolsLisp,
        ...cuix.xmlPreviews,
      }
    : {};

  const inspectorKeys = Object.keys(inspectorFiles);
  const activeContent = inspectorFiles[selectedFile] ?? '';
  const allXmlValid = cuix ? cuix.xmlChecks.every((c) => c.valid) : false;

  const handleCopy = async () => {
    if (!activeContent) return;
    const ok = await copyTextToClipboard(activeContent);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Auto-Load on CUILOAD · Ribbon Tab + Classic Menu Bar · Command Line Optional
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">SurveyPro.cuix Auto-Load Studio</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Run <span className="font-mono font-medium">CUILOAD</span> once on <span className="font-mono">SurveyPro.cuix</span> and AutoCAD automatically executes <span className="font-mono">SurveyPro.mnl</span> to enable the Menu Bar (<span className="font-mono">MENUBAR 1</span>), show the <strong>SurveyPro</strong> Ribbon tab, and load click-to-run LISP tools.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleDownloadCuix()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" /> SurveyPro.cuix Only
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleDownloadBundle()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {generating ? 'Building...' : 'Download CUILOAD Bundle (.zip)'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 rounded-md px-4 py-2.5 text-xs">
          {statusMsg}
        </div>
      )}

      {/* Package Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">CUIX Size</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {cuix ? `${(cuix.sizeBytes / 1024).toFixed(1)} KB` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Ribbon + PopMenuBar</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Click-to-Run Tools</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {cuix?.commandCount ?? CUIX_COMMANDS.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">LISP instant + .NET DLL</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Embedded PNG Icons</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {cuix?.iconCount ?? CUIX_COMMANDS.length * 2}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">16×16 &amp; 32×32 px</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">XML Integrity</div>
          <div className={`mt-1 text-xl font-semibold ${allXmlValid ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
            {cuix ? (allXmlValid ? 'Valid' : 'Check') : 'Pending'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{cuix?.xmlChecks.length ?? 6} XML parts verified</div>
        </div>
      </div>

      {/* Config & One-Step Auto-Load Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Menu Group &amp; XML Checks</h2>
            <FileArchive className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <label className="block space-y-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Menu Group Name</span>
            <div className="flex gap-2">
              <input
                value={menuGroupName}
                onChange={(e) => setMenuGroupName(e.target.value.toUpperCase().replaceAll(/[^A-Z0-9_]/g, ''))}
                className="flex-1 font-mono text-xs px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-md"
              />
              <button
                type="button"
                onClick={() => void buildPackage(menuGroupName)}
                className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
              >
                Rebuild
              </button>
            </div>
          </label>
          <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 space-y-1.5 text-xs">
            {cuix?.xmlChecks.map((chk) => (
              <div key={chk.file} className="flex items-center justify-between gap-2">
                <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{chk.file}</span>
                {chk.valid ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium shrink-0">
                    <XCircle className="w-3.5 h-3.5" /> Error
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">One-Step Automatic Loading via CUILOAD</h2>
          <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
            <li>Download and unzip <strong>SurveyPro_CUILOAD_Bundle.zip</strong> to a permanent folder (e.g. <span className="font-mono">C:\SurveyPro_CUILOAD\</span>). Keep all files together.</li>
            <li>Open AutoCAD 2025, type <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">CUILOAD</span>, browse to <span className="font-mono">SurveyPro.cuix</span>, and click <strong>Load</strong>.</li>
            <li>AutoCAD <strong>automatically runs <span className="font-mono">SurveyPro.mnl</span></strong> — it enables the Menu Bar (<span className="font-mono">MENUBAR 1</span>), loads <span className="font-mono">SurveyPro_AutoTools.lsp</span>, and auto-loads <span className="font-mono">SurveyPro.CAD2025.dll</span> if placed in the same folder.</li>
            <li>Click any tool from the <strong>SurveyPro</strong> Ribbon tab or the <strong>SurveyPro</strong> pull-down Menu Bar. Typing LISP commands at the command line is optional.</li>
          </ol>
          <div className="mt-2 border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 rounded-md px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>Tip for full .NET tools (Clipboard, KMZ, Earthwork):</strong> Place compiled <span className="font-mono">SurveyPro.CAD2025.dll</span> into the same folder as <span className="font-mono">SurveyPro.cuix</span> so <span className="font-mono">SurveyPro.mnl</span> loads it automatically. For desktop native CUIX re-save, run <span className="font-mono">SPBUILDCUIX</span>.
          </div>
        </section>
      </div>

      {/* Classic AutoCAD MenuBar Interactive Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1 text-xs">
          <span className="px-2 py-1 text-slate-400 dark:text-slate-500">File</span>
          <span className="px-2 py-1 text-slate-400 dark:text-slate-500">Edit</span>
          <span className="px-2 py-1 text-slate-400 dark:text-slate-500">View</span>
          <span className="px-2 py-1 text-slate-400 dark:text-slate-500">Home</span>
          <span className="px-2 py-1 text-slate-400 dark:text-slate-500">Tools</span>
          <span className="px-2.5 py-1 bg-blue-700 dark:bg-blue-600 text-white font-semibold rounded">SurveyPro ▾</span>
          <span className="ml-auto text-[11px] text-slate-500 dark:text-slate-400">AutoCAD MenuBar Preview (MENUBAR = 1)</span>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          {CUIX_PANEL_ORDER.map((panel) => {
            const cmds = CUIX_COMMANDS.filter((c) => c.panel === panel);
            return (
              <div key={panel} className="border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
                <div className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <span>{MENU_LABELS[panel]}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                  {cmds.map((cmd) => (
                    <div
                      key={cmd.id}
                      title={`${cmd.macro.trim()} — ${cmd.tooltip}`}
                      className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11.5px] hover:bg-blue-50/50 dark:hover:bg-blue-950/50"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate">{cmd.label}</span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                        {cmd.requiresDll ? 'DLL' : 'LISP'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Code / XML Inspector including SurveyPro.mnl */}
      {cuix && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1">
              {inspectorKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedFile(k)}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                    selectedFile === k
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-slate-200 dark:border-slate-800 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="max-h-80 overflow-auto bg-slate-950 text-slate-100 p-4 font-mono text-[11.5px] leading-relaxed">
            {activeContent}
          </pre>
        </section>
      )}
    </div>
  );
}
