namespace Orche.Api.Data;

public enum ScanStatus { Queued, Running, Done, Failed }

/// <summary>A single run of a tool against a target.</summary>
public sealed class Scan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Target { get; set; } = "";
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
    public Guid ScanId { get; set; }
    public string Type { get; set; } = "subdomain";
    public string Value { get; set; } = "";
    public DateTimeOffset DiscoveredAt { get; set; } = DateTimeOffset.UtcNow;
}
