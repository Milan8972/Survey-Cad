import { useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  parseDelimitedText,
  SAMPLE_EXCEL_TSV,
  tableToAutoCadOutput,
  tableToExcelTsv,
} from '../engine/clipboard';
import type { SurveyPoint } from '../engine/types';
import { copyTextToClipboard, downloadTextFile } from '../utils/download';

interface ClipboardViewProps {
  points: SurveyPoint[];
  defaultLayer: string;
}

export function ClipboardView({ points, defaultLayer }: ClipboardViewProps) {
  const [rawInput, setRawInput] = useState(SAMPLE_EXCEL_TSV);
  const [outputMode, setOutputMode] = useState<'TABLE' | 'MTEXT' | 'TEXT'>('TABLE');
  const [insertionX, setInsertionX] = useState('386820.000');
  const [insertionY, setInsertionY] = useState('2615200.000');
  const [textHeight, setTextHeight] = useState('1.5');
  const [colWidth, setColWidth] = useState('24');
  const [rowHeight, setRowHeight] = useState('3.5');
  const [copiedState, setCopiedState] = useState<'cad' | 'excel' | null>(null);

  const parsed = useMemo(() => parseDelimitedText(rawInput), [rawInput]);

  const cadPayload = useMemo(
    () =>
      tableToAutoCadOutput(parsed, outputMode, {
        insertionX: Number(insertionX) || 0,
        insertionY: Number(insertionY) || 0,
        textHeight: Number(textHeight) || 1.5,
        colWidth: Number(colWidth) || 24,
        rowHeight: Number(rowHeight) || 3.5,
        layer: defaultLayer,
      }),
    [parsed, outputMode, insertionX, insertionY, textHeight, colWidth, rowHeight, defaultLayer]
  );

  const excelOutTsv = useMemo(() => {
    const header = ['Point ID', 'Easting (m)', 'Northing (m)', 'Elevation (m)', 'Description'];
    const data = points.map((p) => [
      p.id,
      p.easting.toFixed(3),
      p.northing.toFixed(3),
      p.elevation !== null ? p.elevation.toFixed(3) : '',
      p.description,
    ]);
    return tableToExcelTsv([header, ...data]);
  }, [points]);

  const handleCopy = async (text: string, type: 'cad' | 'excel') => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedState(type);
      setTimeout(() => setCopiedState(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">SPCLIPIN · SPCLIPOUT · RFC-4180 + Tab-Separated Parser</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Excel-to-AutoCAD Clipboard Engine</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Paste ranges directly from Excel to detect rows, columns, blank cells, quoted newlines, and Unicode text before inserting into AutoCAD 2025.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleCopy(excelOutTsv, 'excel')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedState === 'excel' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedState === 'excel' ? 'Copied for Excel' : `Copy ${points.length} Points for Excel (SPCLIPOUT)`}
        </button>
      </div>

      {/* Input & Output Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">SPCLIPIN Input Buffer</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRawInput(SAMPLE_EXCEL_TSV)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-md cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" /> Load Sample
              </button>
              <button
                type="button"
                onClick={() => setRawInput('')}
                className="px-2.5 py-1 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-md cursor-pointer whitespace-nowrap"
              >
                Clear
              </button>
            </div>
          </div>

          <textarea
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={8}
            placeholder="Paste cells copied from Microsoft Excel, LibreOffice Calc, or CSV..."
            className="w-full rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-3 py-2.5 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            <span>Rows: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{parsed.rowCount}</strong></span>
            <span>Columns: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{parsed.colCount}</strong></span>
            <span>Empty cells: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{parsed.emptyCellCount}</strong></span>
            <span>Delimiter: <strong className="font-mono text-slate-900 dark:text-slate-100">{parsed.delimiter === '\t' ? 'TAB' : parsed.delimiter}</strong></span>
            <span>Unicode: <strong className="text-slate-900 dark:text-slate-100">{parsed.hasUnicode ? 'Detected' : 'ASCII'}</strong></span>
          </div>

          {parsed.warnings.length > 0 && (
            <div className="border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 rounded-md px-3.5 py-2.5 space-y-1 text-xs text-amber-800 dark:text-amber-200">
              {parsed.warnings.map((w, i) => (
                <div key={i}>Note: {w}</div>
              ))}
            </div>
          )}
        </div>

        {/* Insertion Settings + CAD Output */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">AutoCAD 2025 Output Mode</h2>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
              {(['TABLE', 'MTEXT', 'TEXT'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setOutputMode(m)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    outputMode === m ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Origin X</span>
              <input value={insertionX} onChange={(e) => setInsertionX(e.target.value)} className="w-full px-2 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Origin Y</span>
              <input value={insertionY} onChange={(e) => setInsertionY(e.target.value)} className="w-full px-2 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Text H</span>
              <input value={textHeight} onChange={(e) => setTextHeight(e.target.value)} className="w-full px-2 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Col W</span>
              <input value={colWidth} onChange={(e) => setColWidth(e.target.value)} className="w-full px-2 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Row H</span>
              <input value={rowHeight} onChange={(e) => setRowHeight(e.target.value)} className="w-full px-2 py-1.5 font-mono border border-slate-200 dark:border-slate-800 rounded-md" />
            </label>
          </div>

          <pre className="w-full max-h-48 overflow-auto rounded-md border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-slate-950 text-slate-100 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
            {cadPayload}
          </pre>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(cadPayload, 'cad')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
            >
              {copiedState === 'cad' ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedState === 'cad' ? 'Copied' : 'Copy CAD Script'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`spclipin_${outputMode.toLowerCase()}.scr`, cadPayload)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Download .scr
            </button>
          </div>
        </div>
      </div>

      {/* Parsed Table Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Parsed Tabular Preview</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {parsed.rowCount} rows × {parsed.colCount} cols
          </span>
        </div>
        {parsed.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Paste Excel cells or CSV text above to preview the parsed table structure.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2 px-3 font-mono border-r border-slate-200 dark:border-slate-800 w-10 text-center">#</th>
                  {Array.from({ length: parsed.colCount }, (_, c) => (
                    <th key={c} className="py-2 px-3 font-mono border-r border-slate-200 dark:border-slate-800 last:border-r-0">
                      Col {String.fromCharCode(65 + (c % 26))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {parsed.rows.map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-50/60 dark:bg-slate-800/60 font-medium' : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50'}>
                    <td className="py-2 px-3 font-mono text-slate-400 dark:text-slate-500 border-r border-slate-100 dark:border-slate-800/80 text-center tabular-nums">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isEmpty = cell.trim() === '';
                      return (
                        <td
                          key={cIdx}
                          className={`py-2 px-3 border-r border-slate-100 dark:border-slate-800/80 last:border-r-0 align-top whitespace-pre-wrap font-mono ${
                            isEmpty ? 'bg-amber-50/60 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 italic' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {isEmpty ? '(empty)' : cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
