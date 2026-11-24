namespace Orche.Core.Modules;

/// <summary>
/// A thin wrapper around an external security tool. Port of XPFarm's modules.Module interface,
/// but streaming: Run yields output lines as they arrive so the UI can show live progress.
/// </summary>
public interface IScanModule
{
    /// <summary>Tool name, e.g. "subfinder".</summary>
    string Name { get; }

    /// <summary>UI-friendly description of the tool and its role in the pipeline.</summary>
    string Description { get; }

    /// <summary>True when the tool's binary is available on PATH.</summary>
    bool CheckInstalled();

    /// <summary>Runs the tool against a target, yielding each output line.</summary>
    IAsyncEnumerable<string> RunAsync(string target, CancellationToken ct = default);
}
