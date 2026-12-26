using System.IO;
using System.Text;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Runtime;
using SurveyPro.Clipboard;
using SurveyPro.Core;
using Application = Autodesk.AutoCAD.ApplicationServices.Application;

namespace SurveyPro.Survey;

public sealed class SurveyCommands
{
    [CommandMethod("SPIMP")]
    public void ImportPenzdCsv()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;
        var cfg = SettingsManager.Load();

        var fileRes = ed.GetFileNameForOpen("Select PENZD CSV File");
        if (fileRes.Status != PromptStatus.OK) return;

        var rows = DelimitedParser.Parse(File.ReadAllText(fileRes.StringResult));
        if (rows.Count == 0)
        {
            ed.WriteMessage("\n[SurveyPro] File is empty.");
            return;
        }

        int created = 0, skipped = 0;
        var seenIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        using var lockDoc = doc.LockDocument();
        using var tr = doc.Database.TransactionManager.StartTransaction();
        var btr = (BlockTableRecord)tr.GetObject(doc.Database.CurrentSpaceId, OpenMode.ForWrite);

        for (int i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            if (r.Length < 3) { skipped++; continue; }
            if (i == 0 && !double.TryParse(r[1], out _)) continue; // header

            string id = r[0].Trim();
            if (!double.TryParse(r[1], out double e) || !double.TryParse(r[2], out double n))
            {
                ed.WriteMessage($"\n[Warning] Line {i + 1}: Invalid E/N coordinates.");
                skipped++;
                continue;
            }
            double z = r.Length >= 4 && double.TryParse(r[3], out double zVal) ? zVal : 0.0;
            string desc = r.Length >= 5 ? r[4].Trim() : string.Empty;

            if (!seenIds.Add(id))
                ed.WriteMessage($"\n[Warning] Duplicate Point ID: {id}");

            var pt = new DBPoint(new Point3d(e, n, z));
            btr.AppendEntity(pt);
            tr.AddNewlyCreatedDBObject(pt, true);

            var lbl = new DBText
            {
                Position = new Point3d(e + 0.5, n + 0.5, z),
                Height = cfg.TextHeight,
                TextString = string.IsNullOrEmpty(desc) ? $"{id} ({z:F3})" : $"{id} {desc}"
            };
            btr.AppendEntity(lbl);
            tr.AddNewlyCreatedDBObject(lbl, true);
            created++;
        }

        tr.Commit();
        ed.WriteMessage($"\n[SurveyPro] Imported {created} points ({skipped} skipped).");
    }

    [CommandMethod("SPAREA")]
    public void CalculateClosedPolylineArea()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        if (doc == null) return;
        var ed = doc.Editor;

        var opt = new PromptEntityOptions("\nSelect closed polyline: ");
        opt.SetRejectMessage("\nSelected entity must be a Polyline.");
        opt.AddAllowedClass(typeof(Polyline), true);

        var res = ed.GetEntity(opt);
        if (res.Status != PromptStatus.OK) return;

        using var tr = doc.Database.TransactionManager.StartTransaction();
        var pl = (Polyline)tr.GetObject(res.ObjectId, OpenMode.ForRead);
        if (!pl.Closed)
        {
            ed.WriteMessage("\n[SurveyPro] Selected polyline is not closed. Area cancelled.");
            return;
        }

        double sqm = Math.Abs(pl.Area);
        double ha = sqm / 10000.0;
        double ac = sqm / 4046.8564224;
        ed.WriteMessage($"\n[SurveyPro] Area = {sqm:F3} m² | {ha:F4} ha | {ac:F4} acres | Perimeter = {pl.Length:F3} m");
        tr.Commit();
    }
}