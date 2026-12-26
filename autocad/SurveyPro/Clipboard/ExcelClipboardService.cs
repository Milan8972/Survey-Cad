using System.Text;
using System.Windows;
using Autodesk.AutoCAD.ApplicationServices;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Runtime;
using Application = Autodesk.AutoCAD.ApplicationServices.Application;

namespace SurveyPro.Clipboard;

public static class DelimitedParser
{
    public static List<string[]> Parse(string raw, char? forcedDelimiter = null)
    {
        var rows = new List<string[]>();
        if (string.IsNullOrEmpty(raw)) return rows;
        raw = raw.TrimStart('\uFEFF');

        char delim = forcedDelimiter ?? DetectDelimiter(raw);
        var currentRow = new List<string>();
        var field = new StringBuilder();
        bool inQuotes = false;

        for (int i = 0; i < raw.Length; i++)
        {
            char ch = raw[i];
            char next = i + 1 < raw.Length ? raw[i + 1] : '\0';

            if (inQuotes)
            {
                if (ch == '"')
                {
                    if (next == '"') { field.Append('"'); i++; }
                    else { inQuotes = false; }
                }
                else field.Append(ch);
            }
            else
            {
                if (ch == '"' && field.Length == 0) inQuotes = true;
                else if (ch == delim) { currentRow.Add(field.ToString()); field.Clear(); }
                else if (ch == '\r' && next == '\n') { currentRow.Add(field.ToString()); rows.Add(currentRow.ToArray()); currentRow.Clear(); field.Clear(); i++; }
                else if (ch == '\n' || ch == '\r') { currentRow.Add(field.ToString()); rows.Add(currentRow.ToArray()); currentRow.Clear(); field.Clear(); }
                else field.Append(ch);
            }
        }

        if (field.Length > 0 || currentRow.Count > 0)
        {
            currentRow.Add(field.ToString());
            rows.Add(currentRow.ToArray());
        }

        // Remove trailing blank row emitted by Excel clipboard copy
        while (rows.Count > 0 && rows[^1].Length == 1 && rows[^1][0].Length == 0)
            rows.RemoveAt(rows.Count - 1);

        int maxCols = rows.Count == 0 ? 0 : rows.Max(r => r.Length);
        for (int r = 0; r < rows.Count; r++)
        {
            if (rows[r].Length < maxCols)
            {
                var padded = new string[maxCols];
                Array.Copy(rows[r], padded, rows[r].Length);
                for (int c = rows[r].Length; c < maxCols; c++) padded[c] = string.Empty;
                rows[r] = padded;
            }
        }
        return rows;
    }

    private static char DetectDelimiter(string raw)
    {
        var first = raw.Split(new[] { '\r', '\n' }, 2)[0];
        if (first.Contains('\t')) return '\t';
        if (first.Count(c => c == ';') > first.Count(c => c == ',')) return ';';
        return ',';
    }
}

public sealed class ClipboardCommands
{
    [CommandMethod("SPCLIPIN")]
    public void ImportExcelClipboard()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        string text;
        try
        {
            text = System.Windows.Clipboard.ContainsText(TextDataFormat.UnicodeText)
                ? System.Windows.Clipboard.GetText(TextDataFormat.UnicodeText)
                : System.Windows.Clipboard.GetText();
        }
        catch (System.Exception ex)
        {
            ed.WriteMessage($"\n[SurveyPro] Unable to read Windows clipboard: {ex.Message}");
            return;
        }

        var rows = DelimitedParser.Parse(text);
        if (rows.Count == 0)
        {
            ed.WriteMessage("\n[SurveyPro] Clipboard is empty or contains no tabular rows.");
            return;
        }

        int colCount = rows[0].Length;
        ed.WriteMessage($"\n[SurveyPro] Detected {rows.Count} rows x {colCount} columns.");

        var modeOpts = new PromptKeywordOptions("\nInsert clipboard data as [Table/MText/Text] <Table>: ");
        modeOpts.Keywords.Add("Table");
        modeOpts.Keywords.Add("MText");
        modeOpts.Keywords.Add("Text");
        modeOpts.Keywords.Default = "Table";
        var modeRes = ed.GetKeywords(modeOpts);
        if (modeRes.Status != PromptStatus.OK) return;

        var ptRes = ed.GetPoint("\nPick top-left insertion point: ");
        if (ptRes.Status != PromptStatus.OK) return;

        using var lockDoc = doc.LockDocument();
        using var tr = doc.Database.TransactionManager.StartTransaction();
        var btr = (BlockTableRecord)tr.GetObject(doc.Database.CurrentSpaceId, OpenMode.ForWrite);

        if (modeRes.StringResult == "Table")
        {
            var table = new Table
            {
                TableStyle = doc.Database.Tablestyle,
                Position = ptRes.Value
            };
            table.SetSize(rows.Count, colCount);
            table.SetRowHeight(3.5);
            table.SetColumnWidth(24.0);

            for (int r = 0; r < rows.Count; r++)
                for (int c = 0; c < colCount; c++)
                {
                    table.Cells[r, c].TextString = rows[r][c];
                    table.Cells[r, c].TextHeight = 1.5;
                }

            table.GenerateLayout();
            btr.AppendEntity(table);
            tr.AddNewlyCreatedDBObject(table, true);
        }
        else if (modeRes.StringResult == "MText")
        {
            var sb = new StringBuilder();
            foreach (var r in rows)
                sb.AppendLine(string.Join("  |  ", r.Select(cell => cell.Replace("\n", " "))));
            var mt = new MText
            {
                Location = ptRes.Value,
                TextHeight = 1.5,
                Contents = sb.ToString()
            };
            btr.AppendEntity(mt);
            tr.AddNewlyCreatedDBObject(mt, true);
        }
        else
        {
            for (int r = 0; r < rows.Count; r++)
            {
                for (int c = 0; c < colCount; c++)
                {
                    if (string.IsNullOrWhiteSpace(rows[r][c])) continue;
                    var txt = new DBText
                    {
                        Position = new Point3d(ptRes.Value.X + c * 24.0, ptRes.Value.Y - r * 3.5, ptRes.Value.Z),
                        Height = 1.5,
                        TextString = rows[r][c].Replace("\n", " ")
                    };
                    btr.AppendEntity(txt);
                    tr.AddNewlyCreatedDBObject(txt, true);
                }
            }
        }

        tr.Commit();
        ed.WriteMessage($"\n[SurveyPro] Inserted {rows.Count}x{colCount} clipboard table successfully.");
    }

    [CommandMethod("SPCLIPOUT")]
    public void ExportSelectionToClipboard()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        var selRes = ed.GetSelection();
        if (selRes.Status != PromptStatus.OK) return;

        var sb = new StringBuilder();
        sb.AppendLine("Handle\tEntityType\tLayer\tEasting_X\tNorthing_Y\tElevation_Z\tContent");

        using var tr = doc.Database.TransactionManager.StartTransaction();
        foreach (SelectedObject selObj in selRes.Value)
        {
            if (selObj == null) continue;
            var ent = tr.GetObject(selObj.ObjectId, OpenMode.ForRead) as Entity;
            if (ent == null) continue;

            if (ent is DBPoint p)
                sb.AppendLine($"{ent.Handle}\tPOINT\t{ent.Layer}\t{p.Position.X:F3}\t{p.Position.Y:F3}\t{p.Position.Z:F3}\t");
            else if (ent is DBText t)
                sb.AppendLine($"{ent.Handle}\tTEXT\t{ent.Layer}\t{t.Position.X:F3}\t{t.Position.Y:F3}\t{t.Position.Z:F3}\t{t.TextString}");
            else if (ent is MText m)
                sb.AppendLine($"{ent.Handle}\tMTEXT\t{ent.Layer}\t{m.Location.X:F3}\t{m.Location.Y:F3}\t{m.Location.Z:F3}\t{m.Text.Replace("\r\n", " ").Replace("\n", " ")}");
        }
        tr.Commit();

        System.Windows.Clipboard.SetText(sb.ToString(), TextDataFormat.UnicodeText);
        ed.WriteMessage($"\n[SurveyPro] Copied {selRes.Value.Count} object(s) to clipboard in Excel TSV format.");
    }
}