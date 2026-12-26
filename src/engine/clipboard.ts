import type { ParsedTable } from './types';

export const SAMPLE_EXCEL_TSV = [
  'Point ID\tEasting (m)\tNorthing (m)\tElevation (m)\tDescription',
  'BM-01\t386821.149\t2615178.306\t85.250\t"Benchmark — North Abutment"',
  '1002\t386842.680\t2615186.410\t85.310\tRoad Edge (Left)',
  '1003\t386865.120\t2615195.025\t85.420\tCenterline — Ch 0+050',
  '1004\t386889.450\t2615204.330\t\t"Missing Z check — verify field book"',
  '1005\t386912.880\t2615189.210\t85.480\t"Culvert Headwall\nLine 2: Ø900mm RCC"',
].join('\n');

function detectDelimiter(text: string): '\t' | ',' | ';' {
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  const tabCount = (firstLine.match(/\t/g) ?? []).length;
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  if (tabCount > 0 && tabCount >= commaCount) return '\t';
  if (semiCount > commaCount) return ';';
  return ',';
}

/**
 * Full RFC-4180 compliant state-machine parser for Excel TSV and CSV clipboard payloads.
 * Preserves Unicode, quoted commas/tabs, escaped double-quotes, embedded newlines, and empty cells.
 */
export function parseDelimitedText(input: string, forcedDelimiter?: '\t' | ',' | ';'): ParsedTable {
  const warnings: string[] = [];
  const clean = input.replace(/^\uFEFF/, ''); // Strip UTF-8 BOM if present
  if (!clean.trim()) {
    return {
      rows: [],
      rowCount: 0,
      colCount: 0,
      emptyCellCount: 0,
      delimiter: forcedDelimiter ?? '\t',
      warnings: ['Clipboard input is empty.'],
      hasUnicode: false,
    };
  }

  const delimiter = forcedDelimiter ?? detectDelimiter(clean);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"' && field.length === 0) {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (inQuotes) {
    warnings.push('Unclosed double-quote detected in clipboard payload; trailing field was preserved as-is.');
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Filter strictly trailing completely blank lines created by Excel copy
  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }

  const colCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
  let emptyCellCount = 0;
  let raggedDetected = false;

  const normalized = rows.map((r) => {
    if (r.length < colCount) raggedDetected = true;
    const padded = [...r];
    while (padded.length < colCount) padded.push('');
    padded.forEach((cell) => {
      if (cell.trim() === '') emptyCellCount++;
    });
    return padded;
  });

  if (raggedDetected) {
    warnings.push('Rows have inconsistent column counts; missing cells were padded with blanks.');
  }
  if (emptyCellCount > 0) {
    warnings.push(`${emptyCellCount} empty cell(s) detected and preserved.`);
  }

  const hasUnicode = /[^\x00-\x7F]/.test(clean);

  return {
    rows: normalized,
    rowCount: normalized.length,
    colCount,
    emptyCellCount,
    delimiter,
    warnings,
    hasUnicode,
  };
}

export function tableToExcelTsv(rows: string[][]): string {
  return rows
    .map((r) =>
      r
        .map((cell) => {
          const needsQuote = cell.includes('\t') || cell.includes('\n') || cell.includes('"');
          if (!needsQuote) return cell;
          return `"${cell.replaceAll('"', '""')}"`;
        })
        .join('\t')
    )
    .join('\n');
}

export function tableToAutoCadOutput(
  table: ParsedTable,
  mode: 'TABLE' | 'MTEXT' | 'TEXT',
  options: { insertionX: number; insertionY: number; textHeight: number; colWidth: number; rowHeight: number; layer: string }
): string {
  if (table.rows.length === 0) return '; No rows to insert';
  const { insertionX, insertionY, textHeight, colWidth, rowHeight, layer } = options;

  if (mode === 'TABLE') {
    const serialized = table.rows
      .map((r) => r.map((c) => c.replaceAll('\n', ' / ').replaceAll('"', '""')).join('\t'))
      .join('\\n');
    return `; SurveyPro SPCLIPIN - Native AutoCAD TABLE Payload
; Invoked via C# command SPCLIPIN (preserves Unicode, exact column widths & empty cells)
; Layer: ${layer} | Rows: ${table.rowCount} | Columns: ${table.colCount}
; Insertion Point: (${insertionX.toFixed(3)}, ${insertionY.toFixed(3)}) | RowH: ${rowHeight} | ColW: ${colWidth}
(command "SPCLIPIN_APPLY" "${insertionX.toFixed(3)},${insertionY.toFixed(3)}" ${textHeight} ${colWidth} ${rowHeight} "${layer}")
; TSV Data Block (${table.rowCount}x${table.colCount}):
; ${serialized}`;
  }

  if (mode === 'MTEXT') {
    const colWidths = Array.from({ length: table.colCount }, (_, cIdx) =>
      Math.max(4, ...table.rows.map((r) => (r[cIdx] ?? '').replaceAll('\n', ' ').length))
    );
    const lines = table.rows.map((r) =>
      r.map((cell, idx) => cell.replaceAll('\n', ' ').padEnd(colWidths[idx], ' ')).join('  ')
    );
    return `; SurveyPro SPCLIPIN - MTEXT Aligned Grid (${layer})
-LAYER M "${layer}" 
-MTEXT ${insertionX.toFixed(3)},${insertionY.toFixed(3)} H ${textHeight} W ${(table.colCount * colWidth).toFixed(2)}
${lines.join('\n')}`;
  }

  // Individual TEXT entities per cell
  const lines = [
    `; SurveyPro SPCLIPIN - Individual TEXT Entities (${layer})`,
    `-LAYER M "${layer}" `,
  ];
  table.rows.forEach((r, rIdx) => {
    const y = insertionY - rIdx * rowHeight;
    r.forEach((cell, cIdx) => {
      if (cell.trim() === '') return;
      const x = insertionX + cIdx * colWidth;
      const singleLine = cell.replaceAll('\n', ' ');
      lines.push(`-TEXT ${x.toFixed(3)},${y.toFixed(3)} ${textHeight} 0 ${singleLine}`);
    });
  });
  return lines.join('\n');
}
