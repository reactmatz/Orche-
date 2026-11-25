namespace Orche.Core.Modules;

/// <summary>
/// Resolves scanner binaries. Orche manages its own bin directory (where the in-app installer
/// drops downloaded tools); a tool there wins, otherwise we fall back to the system PATH.
/// </summary>
public static class ToolPaths
{
    public static string BinDir { get; set; } =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Orche", "bin");

    private static IEnumerable<string> FileNames(string tool) =>
        OperatingSystem.IsWindows() ? new[] { tool + ".exe" } : new[] { tool };

    /// <summary>Full path to a managed copy of the tool, or null if Orche hasn't installed it.</summary>
    public static string? Managed(string tool)
    {
        foreach (var name in FileNames(tool))
        {
            var p = Path.Combine(BinDir, name);
            if (File.Exists(p)) return p;
        }
        return null;
    }

    /// <summary>The managed path if present, else the bare name so the OS resolves it on PATH.</summary>
    public static string Resolve(string tool) => Managed(tool) ?? tool;

    /// <summary>True when the tool is available either in Orche's bin dir or on PATH.</summary>
    public static bool Installed(string tool) => Managed(tool) is not null || ProcessRunner.OnPath(tool);
}
