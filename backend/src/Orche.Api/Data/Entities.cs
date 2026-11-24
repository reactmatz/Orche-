namespace Orche.Api.Data;

public enum ScanStatus { Queued, Running, Done, Failed }

/// <summary>
/// A Target is a workspace for one engagement or bug-bounty program. Everything — scans,
/// assets, findings — belongs to a Target, and its Scope lists the root domains in play.
/// </summary>
public sealed class Target
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = "";
    /// <summary>In-scope roots, one per line (e.g. "example.com"). Empty means no scope guard.</summary>
    public string Scope { get; set; } = "";
    public string Note { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<Scan> Scans { get; set; } = new();
    public List<Asset> Assets { get; set; } = new();
}

/// <summary>A single run of a tool against one input host/domain within a Target.</summary>
public sealed class Scan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TargetId { get; set; }
    /// <summary>The host or domain this scan was run against.</summary>
    public string Input { get; set; } = "";
    public string Module { get; set; } = "subfinder";
    public ScanStatus Status { get; set; } = ScanStatus.Queued;
    public string? Error { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? FinishedAt { get; set; }
    public List<Asset> Assets { get; set; } = new();
}

/// <summary>An asset discovered by a scan — for subfinder, a subdomain.</summary>
public sealed class Asset
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TargetId { get; set; }
    public Guid ScanId { get; set; }
    public string Type { get; set; } = "subdomain";
    public string Value { get; set; } = "";
    public DateTimeOffset DiscoveredAt { get; set; } = DateTimeOffset.UtcNow;
}
