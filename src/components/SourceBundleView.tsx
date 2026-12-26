import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { AUTOCAD_SOURCE_FILES } from '../data/autocadSourceBundle';
import { copyTextToClipboard, downloadTextFile } from '../utils/download';

interface SourceBundleViewProps {
  onDownloadZip: () => void;
  zipMessage: string | null;
}

export function SourceBundleView({ onDownloadZip, zipMessage }: SourceBundleViewProps) {
  const [selectedPath, setSelectedPath] = useState(AUTOCAD_SOURCE_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [filterCat, setFilterCat] = useState<string>('All');

  const categories = ['All', ...Array.from(new Set(AUTOCAD_SOURCE_FILES.map((f) => f.category)))];
  const filteredFiles = filterCat === 'All'
    ? AUTOCAD_SOURCE_FILES
    : AUTOCAD_SOURCE_FILES.filter((f) => f.category === filterCat);
  const activeFile = AUTOCAD_SOURCE_FILES.find((f) => f.path === selectedPath) ?? AUTOCAD_SOURCE_FILES[0];

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(activeFile.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Visual Studio Solution · .NET 8.0-windows · AutoLISP · Native CUIX Builder · xUnit Tests
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">AutoCAD 2025 Source Package</h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect every C# plugin file, AutoLISP module, native CUIX builder, sample CSV, and build instruction before downloading the release ZIP.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" /> Download Full ZIP ({AUTOCAD_SOURCE_FILES.length} files)
        </button>
      </div>

      {zipMessage && (
        <div className="border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-md px-4 py-2.5 text-xs">
          {zipMessage}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              filterCat === cat
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 border border-slate-200 bg-white rounded-lg overflow-hidden">
        {/* File Tree */}
        <div className="xl:col-span-4 border-b xl:border-b-0 xl:border-r border-slate-200 max-h-[600px] overflow-y-auto divide-y divide-slate-100">
          {filteredFiles.map((file) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setSelectedPath(file.path)}
              className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start gap-2.5 ${
                file.path === activeFile.path ? 'bg-blue-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <FileCode2 className={`w-4 h-4 mt-0.5 shrink-0 ${file.path === activeFile.path ? 'text-blue-700' : 'text-slate-400'}`} />
              <div className="min-w-0">
                <div className={`font-mono text-xs truncate ${file.path === activeFile.path ? 'font-semibold text-blue-900' : 'text-slate-800'}`}>
                  {file.path}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{file.category} · {file.content.split('\n').length} lines</div>
              </div>
            </button>
          ))}
        </div>

        {/* Code Viewer */}
        <div className="xl:col-span-8 flex flex-col min-w-0">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-slate-900 truncate">{activeFile.path}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{activeFile.description}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFile.path.split('/').pop() ?? 'file.txt', activeFile.content)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> File
              </button>
            </div>
          </div>
          <pre className="flex-1 max-h-[540px] overflow-auto bg-slate-950 text-slate-100 p-4 font-mono text-[11.5px] leading-relaxed">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
}
