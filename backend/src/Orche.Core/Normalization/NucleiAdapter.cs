using Orche.Core.Findings;

namespace Orche.Core.Normalization;

/// <summary>
/// Adapts nuclei's JSONL output into findings. Stubbed for the first slice — the fields it reads
/// (template-id, info.name/severity, matched-at, classification.cve-id/cwe-id) match nuclei's
/// schema, so wiring the nuclei module into the pipeline is the next step.
/// </summary>
public sealed class NucleiAdapter : ISourceAdapter
{
    public string Source => "nuclei";

    public IEnumerable<Finding> Adapt(string target, IReadOnlyList<Dictionary<string, object?>> raw)
    {
        foreach (var row in raw)
        {
            var info = row.GetValueOrDefault("info") as Dictionary<string, object?> ?? new();
            yield return new Finding
            {
                Source = Source,
                Target = target,
                Location = row.GetValueOrDefault("matched-at")?.ToString() ?? target,
                Title = info.GetValueOrDefault("name")?.ToString()
                        ?? row.GetValueOrDefault("template-id")?.ToString() ?? "nuclei finding",
                Severity = Severity.Normalize(info.GetValueOrDefault("severity")?.ToString()),
                Raw = row,
            };
        }
    }
}
