namespace Orche.Api.Data;

public enum ScanStatus { Queued, Running, Done, Failed, Stopped }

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
    public List<Finding> Findings { get; set; } = new();
}

/// <summary>One run of the recon pipeline against an input host/domain within a Target.</summary>
public sealed class Scan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TargetId { get; set; }
    /// <summary>The host or domain this scan was run against.</summary>
    public string Input { get; set; } = "";
    public string Module { get; set; } = "pipeline";
    /// <summary>Vuln-hunting profile that shapes the nuclei stage (full, cve, takeover, exposure, misconfig, critical).</summary>
    public string Preset { get; set; } = "full";
    public ScanStatus Status { get; set; } = ScanStatus.Queued;
    public string? Error { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? FinishedAt { get; set; }
    public List<Asset> Assets { get; set; } = new();
}

/// <summary>A host discovered by a scan, enriched as the pipeline advances (httpx, naabu).</summary>
public sealed class Asset
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TargetId { get; set; }
    public Guid ScanId { get; set; }
    public string Type { get; set; } = "subdomain";
    public string Value { get; set; } = "";
    // httpx enrichment
    public bool Live { get; set; }
    public int? Status { get; set; }
    public string? Title { get; set; }
    public string? Tech { get; set; }
    public string? Url { get; set; }
    // naabu enrichment: comma-separated open ports
    public string? Ports { get; set; }
    public DateTimeOffset DiscoveredAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>A vulnerability finding produced by nuclei.</summary>
public sealed class Finding
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TargetId { get; set; }
    public Guid ScanId { get; set; }
    public string Host { get; set; } = "";
    public string Title { get; set; } = "";
    public string Severity { get; set; } = "info";
    public string TemplateId { get; set; } = "";
    public string? Cwe { get; set; }
    public string? Cve { get; set; }
    public string? MatchedAt { get; set; }
    /// <summary>Triage state: open, confirmed, reported, duplicate, false_positive.</summary>
    public string State { get; set; } = "open";
    public string Note { get; set; } = "";
    public bool Starred { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
