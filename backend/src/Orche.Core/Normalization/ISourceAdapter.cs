using Orche.Core.Findings;

namespace Orche.Core.Normalization;

/// <summary>Turns one scanner's raw output into canonical findings. Port of XPFarm's Adapter interface.</summary>
public interface ISourceAdapter
{
    /// <summary>Source name this adapter handles, e.g. "nuclei".</summary>
    string Source { get; }

    /// <summary>Parses one raw result record into zero or more findings.</summary>
    IEnumerable<Finding> Adapt(string target, IReadOnlyList<Dictionary<string, object?>> raw);
}

/// <summary>Enriches a finding in place (CWE → CVSS → EPSS → KEV). Port of XPFarm's Enricher interface.</summary>
public interface IEnricher
{
    string Name { get; }
    void Enrich(Finding finding);
}
