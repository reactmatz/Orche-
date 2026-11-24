namespace Orche.Core.Findings;

/// <summary>Checks whether a host falls within a Target's scope (its list of root domains).</summary>
public static class Scope
{
    /// <summary>Parses scope text (one root per line or comma-separated) into bare host roots.</summary>
    public static IReadOnlyList<string> Parse(string? scope) =>
        (scope ?? "")
        .Split(new[] { '\n', '\r', ',', ' ', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(Normalize)
        .Where(s => s.Length > 0)
        .Distinct()
        .ToList();

    /// <summary>True when the input host equals a root or is a subdomain of one. Empty scope allows anything.</summary>
    public static bool Contains(string? scope, string input)
    {
        var roots = Parse(scope);
        if (roots.Count == 0) return true;
        var host = Normalize(input);
        return roots.Any(r => host == r || host.EndsWith("." + r, StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>Strips scheme, path, port and a leading "*." so "https://API.example.com/x" → "api.example.com".</summary>
    private static string Normalize(string raw)
    {
        var s = (raw ?? "").Trim().ToLowerInvariant();
        if (s.Length == 0) return s;
        var scheme = s.IndexOf("://", StringComparison.Ordinal);
        if (scheme >= 0) s = s[(scheme + 3)..];
        s = s.Split('/', '?', '#')[0];
        if (s.StartsWith("*.")) s = s[2..];
        var colon = s.IndexOf(':');
        if (colon >= 0) s = s[..colon];
        return s.Trim('.');
    }
}
