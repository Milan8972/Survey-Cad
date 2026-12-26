using System.Reflection;

string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
string installDir = Path.Combine(appData, "SurveyProCAD2025");
string bundleDir = Path.Combine(appData, "Autodesk", "ApplicationPlugins", "SurveyProCAD2025.bundle");
string bundleContents = Path.Combine(bundleDir, "Contents");

Directory.CreateDirectory(installDir);
Directory.CreateDirectory(bundleContents);

var asm = Assembly.GetExecutingAssembly();
foreach (string resName in asm.GetManifestResourceNames())
{
    int idx = resName.IndexOf(".Payload.", StringComparison.Ordinal);
    if (idx < 0) continue;
    string fileName = resName[(idx + ".Payload.".Length)..];

    using Stream? stream = asm.GetManifestResourceStream(resName);
    if (stream == null) continue;

    string target = fileName == "PackageContents.xml"
        ? Path.Combine(bundleDir, fileName)
        : Path.Combine(bundleContents, fileName);

    string mirror = Path.Combine(installDir, fileName);
    if (fileName == "surveypro.config.json" && File.Exists(mirror))
    {
        File.Copy(mirror, Path.Combine(installDir, $"surveypro.config.{DateTime.Now:yyyyMMdd_HHmmss}.bak"), true);
    }
    else
    {
        using var fs1 = File.Create(target);
        stream.CopyTo(fs1);
        stream.Position = 0;
        using var fs2 = File.Create(mirror);
        stream.CopyTo(fs2);
        Console.WriteLine($"[INSTALLED] {fileName}");
    }
}

Console.WriteLine("\nSurveyPro CAD 2025 installed successfully! Restart AutoCAD 2025.");
Console.WriteLine("Press any key to exit...");
Console.ReadKey();
