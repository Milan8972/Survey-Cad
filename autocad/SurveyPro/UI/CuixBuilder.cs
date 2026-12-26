using Autodesk.AutoCAD.Customization;
using Autodesk.AutoCAD.Runtime;

namespace SurveyPro.UI;

/// <summary>
/// Generates a genuine partial AutoCAD 2025 CUIX file using Autodesk.AutoCAD.Customization.
/// Never renames an MNU file to CUIX.
/// Run SPBUILDCUIX once in AutoCAD 2025 to emit and verify SurveyPro.cuix.
/// </summary>
public sealed class CuixBuilder
{
    [CommandMethod("SPBUILDCUIX")]
    public void BuildNativeCuix()
    {
        var outputPath = System.IO.Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "SurveyProCAD2025",
            "SurveyPro.cuix");

        var cs = new CustomizationSection();
        cs.MenuGroupName = "SURVEYPRO2025";

        var group = new MacroGroup("SurveyProMacros", cs.MenuGroup);
        MacroAdd(group, "SPEN", "EN Coordinate", "^C^CSPEN ");
        MacroAdd(group, "SPAREA", "Area Calc", "^C^CSPAREA ");
        MacroAdd(group, "SPTEXT", "Batch Text", "^C^CSPTEXT ");
        MacroAdd(group, "SPIMP", "Point Import", "^C^CSPIMP ");
        MacroAdd(group, "SPEXP", "Point Export", "^C^CSPEXP ");
        MacroAdd(group, "SPCLIPIN", "Excel to CAD", "^C^CSPCLIPIN ");
        MacroAdd(group, "SPCLIPOUT", "CAD to Excel", "^C^CSPCLIPOUT ");
        MacroAdd(group, "SPKML", "KML Export", "^C^CSPKML ");
        MacroAdd(group, "SPKMZ", "KMZ Export", "^C^CSPKMZ ");
        MacroAdd(group, "SPLSEC", "L-Section", "^C^CSPLSEC ");
        MacroAdd(group, "SPXSEC", "Cross-Section", "^C^CSPXSEC ");
        MacroAdd(group, "SPVOL", "Earthwork Vol", "^C^CSPVOL ");
        MacroAdd(group, "SPROW", "ROW Extract", "^C^CSPROW ");

        var ribbon = cs.MenuGroup.RibbonRoot;
        var tab = new RibbonTabSource(ribbon) { Text = "SurveyPro", Name = "SurveyPro CAD 2025" };
        ribbon.RibbonTabSources.Add(tab);

        AddPanel(ribbon, tab, "SURVEY", new[] { "SPEN", "SPAREA", "SPTEXT", "SPIMP", "SPEXP" });
        AddPanel(ribbon, tab, "CLIPBOARD", new[] { "SPCLIPIN", "SPCLIPOUT" });
        AddPanel(ribbon, tab, "GIS", new[] { "SPKML", "SPKMZ" });
        AddPanel(ribbon, tab, "ROAD", new[] { "SPLSEC", "SPXSEC", "SPVOL", "SPROW" });

        System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(outputPath)!);
        cs.SaveAs(outputPath);

        var ed = Autodesk.AutoCAD.ApplicationServices.Application.DocumentManager.MdiActiveDocument?.Editor;
        ed?.WriteMessage($"\n[SurveyPro] Native CUIX generated at: {outputPath}");
    }

    private static MenuMacro MacroAdd(MacroGroup grp, string cmd, string name, string macro)
    {
        var mm = new MenuMacro(grp, name, macro, cmd);
        mm.macro.Name = name;
        return mm;
    }

    private static void AddPanel(RibbonRoot root, RibbonTabSource tab, string title, string[] ids)
    {
        var ps = new RibbonPanelSource(root) { Text = title, Name = title };
        root.RibbonPanelSources.Add(ps);
        var row = new RibbonRow();
        ps.Items.Add(row);
        foreach (var id in ids)
        {
            row.Items.Add(new RibbonCommandButton(row)
            {
                Text = id,
                MacroID = id,
                ButtonStyle = RibbonButtonStyle.LargeWithText
            });
        }
        tab.Items.Add(new RibbonPanelSourceReference(tab) { PanelId = ps.Id });
    }
}