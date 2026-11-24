namespace Orche.Core.Findings;

/// <summary>Canonical severity scale. Every adapter maps its own scale into these.</summary>
public static class Severity
{
    public const string Info = "info";
    public const string Low = "low";
    public const string Medium = "medium";
    public const string High = "high";
    public const string Critical = "critical";

    /// <summary>Maps any scanner-specific severity string into a canonical value, defaulting to Info.</summary>
    public static string Normalize(string? raw) => (raw ?? "").Trim().ToLowerInvariant() switch
    {
        "critical" => Critical,
        "high" or "error" => High,
        "medium" or "warning" or "moderate" => Medium,
        "low" or "note" => Low,
        _ => Info,
    };

    /// <summary>Sort weight, highest severity first.</summary>
    public static int Rank(string severity) => severity switch
    {
        Critical => 5, High => 4, Medium => 3, Low => 2, _ => 1,
    };
}
