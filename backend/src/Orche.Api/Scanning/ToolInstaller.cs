using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Text.Json;
using Orche.Core.Modules;

namespace Orche.Api.Scanning;

public sealed record ToolSpec(string Name, string Repo, string Description, string? Hint = null);

/// <summary>
/// Downloads ProjectDiscovery scanner binaries from their official GitHub releases into Orche's
/// managed bin dir — so the user installs tools from inside the app, without needing Go.
/// </summary>
public sealed class ToolInstaller(IHttpClientFactory http, ILogger<ToolInstaller> log)
{
    public static readonly IReadOnlyList<ToolSpec> Catalog = new[]
    {
        new ToolSpec("subfinder", "projectdiscovery/subfinder", "Passive subdomain discovery"),
        new ToolSpec("httpx", "projectdiscovery/httpx", "Probe live hosts, titles and tech"),
        new ToolSpec("naabu", "projectdiscovery/naabu", "Fast port scanner", "Windows: also install Npcap for SYN scans"),
        new ToolSpec("nuclei", "projectdiscovery/nuclei", "Template-based vulnerability scanner"),
        new ToolSpec("katana", "projectdiscovery/katana", "Crawl and map endpoints"),
    };

    public static ToolSpec? Spec(string name) => Catalog.FirstOrDefault(t => t.Name.Equals(name, StringComparison.OrdinalIgnoreCase));

    public IEnumerable<object> List() => Catalog.Select(t => new
    {
        t.Name, t.Description, t.Hint,
        installed = ToolPaths.Installed(t.Name),
        managed = ToolPaths.Managed(t.Name) is not null,
    });

    /// <summary>Downloads the latest release of one tool and extracts its binary into the bin dir.</summary>
    public async Task<string> InstallAsync(string name, CancellationToken ct = default)
    {
        var spec = Spec(name) ?? throw new InvalidOperationException($"unknown tool '{name}'");
        var client = http.CreateClient("github");

        // Find the release asset for this OS/arch (e.g. subfinder_2.6.6_windows_amd64.zip).
        using var relDoc = JsonDocument.Parse(await client.GetStringAsync($"https://api.github.com/repos/{spec.Repo}/releases/latest", ct));
        var tag = relDoc.RootElement.GetProperty("tag_name").GetString() ?? "latest";
        var token = $"{OsToken()}_{ArchToken()}";
        string? url = null;
        foreach (var asset in relDoc.RootElement.GetProperty("assets").EnumerateArray())
        {
            var an = asset.GetProperty("name").GetString() ?? "";
            if (an.Contains(token, StringComparison.OrdinalIgnoreCase) && an.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
            {
                url = asset.GetProperty("browser_download_url").GetString();
                break;
            }
        }
        if (url is null) throw new InvalidOperationException($"no {token} build in {spec.Repo} {tag}");

        Directory.CreateDirectory(ToolPaths.BinDir);
        var tmpZip = Path.Combine(Path.GetTempPath(), $"orche-{spec.Name}-{Guid.NewGuid():N}.zip");
        try
        {
            await using (var src = await client.GetStreamAsync(url, ct))
            await using (var dst = File.Create(tmpZip))
                await src.CopyToAsync(dst, ct);

            var exeName = OperatingSystem.IsWindows() ? spec.Name + ".exe" : spec.Name;
            using var zip = ZipFile.OpenRead(tmpZip);
            var entry = zip.Entries.FirstOrDefault(e => Path.GetFileName(e.FullName).Equals(exeName, StringComparison.OrdinalIgnoreCase))
                ?? throw new InvalidOperationException($"{exeName} not found in the release archive");
            var dest = Path.Combine(ToolPaths.BinDir, exeName);
            entry.ExtractToFile(dest, overwrite: true);
            if (!OperatingSystem.IsWindows()) MakeExecutable(dest);
            log.LogInformation("installed {Tool} {Tag} -> {Dest}", spec.Name, tag, dest);
            return tag;
        }
        finally
        {
            try { File.Delete(tmpZip); } catch { /* best effort */ }
        }
    }

    private static string OsToken() =>
        OperatingSystem.IsWindows() ? "windows" : OperatingSystem.IsMacOS() ? "macOS" : "linux";

    private static string ArchToken() => RuntimeInformation.OSArchitecture switch
    {
        Architecture.Arm64 => "arm64",
        Architecture.X86 => "386",
        _ => "amd64",
    };

    private static void MakeExecutable(string path)
    {
        try { File.SetUnixFileMode(path, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute | UnixFileMode.GroupRead | UnixFileMode.GroupExecute | UnixFileMode.OtherRead | UnixFileMode.OtherExecute); }
        catch { /* ignore */ }
    }
}
