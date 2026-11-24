using System.Security.Cryptography;
using System.Text;

namespace Orche.Core.Findings;

/// <summary>Deterministic fingerprints for deduplication. Port of XPFarm's dedupe.GenerateFingerprint.</summary>
public static class Fingerprint
{
    private const char Sep = '\u0000';

    public static string Generate(Finding f)
    {
        // Truncate evidence so rotating tokens/timestamps don't defeat dedup.
        var evidence = f.Evidence.Length > 200 ? f.Evidence[..200] : f.Evidence;
        var parts = string.Join(Sep, new[]
        {
            f.Source.Trim().ToLowerInvariant(),
            f.Target.Trim().ToLowerInvariant(),
            f.Location.Trim().ToLowerInvariant(),
            f.Cwe.Trim().ToUpperInvariant(),
            f.Cve.Trim().ToUpperInvariant(),
            evidence.Trim().ToLowerInvariant(),
        });
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(parts)));
    }

    /// <summary>GroupId = SHA-256 of (cwe + cve + severity + target).</summary>
    public static string GroupId(string cwe, string cve, string severity, string target)
    {
        var parts = string.Join(Sep, new[]
        {
            cwe.Trim().ToUpperInvariant(), cve.Trim().ToUpperInvariant(),
            severity.Trim().ToLowerInvariant(), target.Trim().ToLowerInvariant(),
        });
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(parts)));
    }
}
