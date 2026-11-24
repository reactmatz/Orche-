using System.Net;

namespace Orche.Core.Findings;

public enum TargetType { Ip, Cidr, Domain, Url }

public readonly record struct ParsedTarget(string Value, TargetType Type);

/// <summary>Classifies a raw target string. Port of XPFarm's core target parsing.</summary>
public static class TargetParser
{
    public static ParsedTarget Parse(string raw)
    {
        var value = (raw ?? "").Trim();
        if (value.Contains("://"))
            return new ParsedTarget(value, TargetType.Url);
        if (value.Contains('/') && value.Split('/') is [var ip, var bits]
            && IPAddress.TryParse(ip, out _) && int.TryParse(bits, out _))
            return new ParsedTarget(value, TargetType.Cidr);
        if (IPAddress.TryParse(value, out _))
            return new ParsedTarget(value, TargetType.Ip);
        return new ParsedTarget(value, TargetType.Domain);
    }

    /// <summary>A bare registrable host usable as subfinder's -d argument, or null if not a domain.</summary>
    public static string? AsDomain(string raw)
    {
        var p = Parse(raw);
        if (p.Type == TargetType.Domain) return p.Value;
        if (p.Type == TargetType.Url && Uri.TryCreate(p.Value, UriKind.Absolute, out var u)) return u.Host;
        return null;
    }
}
