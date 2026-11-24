using Orche.Core.Findings;

namespace Orche.Core.Normalization;

/// <summary>
/// Entry point for the finding normalization engine. Port of XPFarm's normalization pipeline:
/// adapt → enrich → fingerprint → deduplicate → group. Enrichment failures never abort the run.
/// </summary>
public sealed class NormalizationPipeline
{
    private readonly Dictionary<string, ISourceAdapter> _adapters;
    private readonly IReadOnlyList<IEnricher> _enrichers;

    public NormalizationPipeline(IEnumerable<ISourceAdapter> adapters, IEnumerable<IEnricher> enrichers)
    {
        _adapters = adapters.ToDictionary(a => a.Source, StringComparer.OrdinalIgnoreCase);
        _enrichers = enrichers.ToList();
    }

    public (List<Finding> findings, List<NormalizedGroup> groups) Run(
        string source, string target, IReadOnlyList<Dictionary<string, object?>> raw)
    {
        if (!_adapters.TryGetValue(source, out var adapter))
            throw new InvalidOperationException($"no adapter registered for source {source}");

        var findings = adapter.Adapt(target, raw).ToList();
        foreach (var f in findings)
        {
            foreach (var e in _enrichers)
            {
                try { e.Enrich(f); }
                catch { /* enrichment is best-effort; never abort the pipeline */ }
            }
            f.Fingerprint = Fingerprint.Generate(f);
        }

        findings = Deduplicate(findings);
        return (findings, Group(findings));
    }

    private static List<Finding> Deduplicate(List<Finding> findings)
    {
        var seen = new HashSet<string>();
        var result = new List<Finding>(findings.Count);
        foreach (var f in findings)
            if (seen.Add(f.Fingerprint))
                result.Add(f);
        return result;
    }

    private static List<NormalizedGroup> Group(List<Finding> findings)
    {
        var groups = new Dictionary<string, NormalizedGroup>();
        foreach (var f in findings)
        {
            var id = Fingerprint.GroupId(f.Cwe, f.Cve, f.Severity, f.Target);
            if (!groups.TryGetValue(id, out var g))
            {
                g = new NormalizedGroup { GroupId = id, Cwe = f.Cwe, Cve = f.Cve, Severity = f.Severity, Target = f.Target };
                groups[id] = g;
            }
            g.Findings.Add(f);
        }
        return groups.Values.OrderByDescending(g => Severity.Rank(g.Severity)).ToList();
    }
}
