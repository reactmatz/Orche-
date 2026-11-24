namespace Orche.Core.Findings;

/// <summary>
/// The canonical security finding every scanner adapter produces.
/// Port of XPFarm's normalization/model.Finding. Only Source, Target, Title and Severity are required.
/// </summary>
public sealed class Finding
{
    public string Id { get; set; } = Guid.NewGuid().ToString();

    /// <summary>Scanner that produced this finding (nuclei, nmap, semgrep, gitleaks...).</summary>
    public required string Source { get; set; }

    /// <summary>Scanned hostname, IP address, or repository URL.</summary>
    public required string Target { get; set; }

    /// <summary>Where the issue was found — a URL, file path, or function name.</summary>
    public string Location { get; set; } = "";

    public required string Title { get; set; }
    public string Description { get; set; } = "";

    /// <summary>One of the <see cref="Severity"/> constants.</summary>
    public string Severity { get; set; } = Findings.Severity.Info;

    /// <summary>Format: "CWE-89". Set by the adapter or the CWE enricher.</summary>
    public string Cwe { get; set; } = "";

    /// <summary>Format: "CVE-2021-44228". Set by the adapter when it maps to a known vuln.</summary>
    public string Cve { get; set; } = "";

    /// <summary>NVD base score (0–10), populated by the CVSS enricher.</summary>
    public double? Cvss { get; set; }

    /// <summary>FIRST.org exploitation probability (0–1), populated by the EPSS enricher.</summary>
    public double? Epss { get; set; }

    /// <summary>True when the CVE appears in CISA's Known Exploited Vulnerabilities catalog.</summary>
    public bool Kev { get; set; }

    /// <summary>Short snippet: matching request, vulnerable line, or secret match.</summary>
    public string Evidence { get; set; } = "";

    /// <summary>Unmodified scanner output that produced this finding.</summary>
    public Dictionary<string, object?> Raw { get; set; } = new();

    /// <summary>SHA-256 of (source + target + location + CWE + CVE + evidence). Set after enrichment.</summary>
    public string Fingerprint { get; set; } = "";

    public List<string> Tags { get; set; } = new();
    public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>Aggregates findings sharing the same (CWE, CVE, Severity, Target) key.</summary>
public sealed class NormalizedGroup
{
    public required string GroupId { get; set; }
    public string Cwe { get; set; } = "";
    public string Cve { get; set; } = "";
    public string Severity { get; set; } = "";
    public string Target { get; set; } = "";
    public List<Finding> Findings { get; set; } = new();
}
