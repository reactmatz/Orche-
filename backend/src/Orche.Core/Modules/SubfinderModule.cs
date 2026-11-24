namespace Orche.Core.Modules;

/// <summary>
/// Passive subdomain discovery via ProjectDiscovery's subfinder. Port of XPFarm's modules.Subfinder.
/// Each yielded line is a discovered subdomain.
/// </summary>
public sealed class SubfinderModule : IScanModule
{
    public string Name => "subfinder";

    public string Description =>
        "Fast passive subdomain discovery. Aggregates OSINT sources to expand the target's " +
        "external attack surface before any active probing begins.";

    public bool CheckInstalled() => ProcessRunner.OnPath("subfinder");

    public IAsyncEnumerable<string> RunAsync(string target, CancellationToken ct = default) =>
        ProcessRunner.StreamLinesAsync("subfinder", new[] { "-d", target, "-silent" }, ct);
}
