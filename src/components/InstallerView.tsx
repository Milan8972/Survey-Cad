import { useState } from 'react';
import { Check, Copy, Download, FolderCheck, HardDriveDownload } from 'lucide-react';
import {
  buildCompileExeBat,
  buildCSharpInstallerProgram,
  buildGitHubReleaseWorkflow,
  buildInnoSetupScript,
  buildInstallBat,
  buildInstallPowerShell,
  buildPackageContentsXml,
  buildUninstallBat,
  buildUninstallPowerShell,
  generateInstallerPackageZip,
} from '../engine/installerBuilder';
import { copyTextToClipboard, downloadBlob, downloadTextFile } from '../utils/download';

const INSTALLER_FILES: { name: string; label: string; content: () => string }[] = [
  { name: 'Install_SurveyPro.ps1', label: 'PowerShell Auto-Deploy Installer', content: buildInstallPowerShell },
  { name: 'Install_SurveyPro.bat', label: 'Batch Installer Wrapper', content: buildInstallBat },
  { name: 'SurveyPro_Setup.iss', label: 'Inno Setup 6 (.iss)', content: buildInnoSetupScript },
  { name: 'Build_Setup_EXE.bat', label: 'Compile EXE + SHA256', content: buildCompileExeBat },
  { name: 'PackageContents.xml', label: 'AutoCAD 2025 .bundle Manifest', content: buildPackageContentsXml },
  { name: 'release.yml', label: 'GitHub Actions Release Workflow', content: buildGitHubReleaseWorkflow },
  { name: 'Uninstall_SurveyPro.ps1', label: 'PowerShell Uninstaller', content: buildUninstallPowerShell },
  { name: 'Uninstall_SurveyPro.bat', label: 'Batch Uninstaller', content: buildUninstallBat },
  { name: 'Program.cs', label: 'C# Single-File EXE Source', content: buildCSharpInstallerProgram },
];

export function InstallerView() {
  const [selected, setSelected] = useState(INSTALLER_FILES[0].name);
  const [version, setVersion] = useState('1.0.0');
  const [downloading, setDownloading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeDef = INSTALLER_FILES.find((f) => f.name === selected) ?? INSTALLER_FILES[0];
  const activeCode = activeDef.content();

  const handleDownloadInstaller = async () => {
    setDownloading(true);
    try {
      const pkg = await generateInstallerPackageZip('SURVEYPRO2025', version.trim() || '1.0.0');
      downloadBlob(`SurveyPro-CAD-2025-GitHub-Release-v${version.trim() || '1.0.0'}.zip`, pkg.blob);
      setStatusMsg(
        `Downloaded SurveyPro-CAD-2025-GitHub-Release-v${version.trim() || '1.0.0'}.zip (${(pkg.sizeBytes / 1024).toFixed(1)} KB, ${pkg.fileList.length} files incl. PowerShell, Batch, Inno Setup .iss, .bundle manifest & GitHub Actions release.yml).`
      );
      setTimeout(() => setStatusMsg(null), 6000);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(activeCode);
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
            GitHub Release Ready · PowerShell + Batch + Inno Setup .iss + GitHub Actions CI
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Windows Installer &amp; Release Scripts</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Complete deployment suite for auto-replacing the <strong>DLL</strong>, <strong>CUIX</strong>, <strong>MNL</strong>, and <strong>AutoLISP loader</strong> into AutoCAD 2025 with <span className="font-mono">TRUSTEDPATHS</span> registration, SHA-256 manifest logging, and clean uninstallation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1.5">
            <span>Version</span>
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value.replaceAll(/[^0-9.]/g, ''))}
              className="w-16 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              aria-label="Release version"
            />
          </label>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadInstaller()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Packaging...' : 'Download GitHub Release ZIP'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 rounded-md px-4 py-2.5 text-xs">
          {statusMsg}
        </div>
      )}

      {/* Target Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <FolderCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" /> Auto-Load Bundle Folder
          </div>
          <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
            %APPDATA%\Autodesk\ApplicationPlugins\SurveyProCAD2025.bundle\
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            AutoCAD 2025 autoloads <span className="font-mono">SurveyPro.cuix</span>, <span className="font-mono">.mnl</span>, <span className="font-mono">SurveyPro_Loader.lsp</span>, and <span className="font-mono">.dll</span> on launch.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <HardDriveDownload className="w-4 h-4 text-blue-700 dark:text-blue-400" /> Mirror &amp; Manifest Folder
          </div>
          <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
            %APPDATA%\SurveyProCAD2025\
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Stores timestamped config backup, <span className="font-mono">install.log</span>, and SHA-256 <span className="font-mono">install-manifest.json</span>.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
            <FolderCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" /> AutoCAD Registry (R25.0)
          </div>
          <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
            HKCU\Software\Autodesk\AutoCAD\R25.0\...\Profiles\*
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Safely appends &amp; cleans <span className="font-mono">TRUSTEDPATHS</span> and <span className="font-mono">ACAD</span> Support Search Path entries.
          </p>
        </div>
      </div>

      {/* Script Inspector */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {INSTALLER_FILES.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => setSelected(f.name)}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                  selected === f.name
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-slate-200 dark:border-slate-800 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(activeDef.name, activeCode)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> File
            </button>
          </div>
        </div>
        <div className="px-5 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 text-[11.5px] text-slate-500 dark:text-slate-400">
          {activeDef.label} · {activeCode.split('\n').length} lines
        </div>
        <pre className="max-h-[520px] overflow-auto bg-slate-950 text-slate-100 p-4 font-mono text-[11.5px] leading-relaxed">
          {activeCode}
        </pre>
      </section>
    </div>
  );
}
