using System.Collections.Concurrent;

namespace Orche.Api.Scanning;

/// <summary>Tracks running scans so they can be cancelled from the Stop button.</summary>
public sealed class ScanControl
{
    private readonly ConcurrentDictionary<Guid, CancellationTokenSource> _running = new();

    public CancellationToken Register(Guid scanId)
    {
        var cts = new CancellationTokenSource();
        _running[scanId] = cts;
        return cts.Token;
    }

    public void Done(Guid scanId)
    {
        if (_running.TryRemove(scanId, out var cts)) cts.Dispose();
    }

    /// <summary>True if the scan was running and a cancel was requested.</summary>
    public bool Stop(Guid scanId)
    {
        if (!_running.TryGetValue(scanId, out var cts)) return false;
        try { cts.Cancel(); } catch { /* already disposed */ }
        return true;
    }

    public bool IsRunning(Guid scanId) => _running.ContainsKey(scanId);
}
