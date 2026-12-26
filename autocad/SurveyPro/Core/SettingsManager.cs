using System.IO;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace SurveyPro.Core;

public static class SettingsManager
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static string ConfigPath =>
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SurveyProCAD2025", "surveypro.config.json");

    public static SurveyProConfig Load()
    {
        try
        {
            if (File.Exists(ConfigPath))
            {
                var json = File.ReadAllText(ConfigPath);
                return JsonSerializer.Deserialize<SurveyProConfig>(json, JsonOptions) ?? new SurveyProConfig();
            }
        }
        catch
        {
            // Fall back cleanly to defaults if config file is corrupted.
        }
        var cfg = new SurveyProConfig();
        Save(cfg);
        return cfg;
    }

    public static void Save(SurveyProConfig config)
    {
        var dir = Path.GetDirectoryName(ConfigPath);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        File.WriteAllText(ConfigPath, JsonSerializer.Serialize(config, JsonOptions));
    }
}