using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Hubs;
using Orche.Core.Findings;
using Orche.Core.Modules;

namespace Orche.Api.Scanning;

/// <summary>
/// Runs a scan in the background: streams the tool's output, persists each discovered asset,
/// and broadcasts stage/asset/done events to the scan's SignalR group. Port of XPFarm's ScanManager,
/// trimmed to the single-tool vertical slice.
/// </summary>
public sealed class ScanRunner(
    IServiceScopeFactory scopeFactory,
    ModuleRegistry modules,
    IHubContext<ScanHub> hub,
    ILogger<ScanRunner> log)
{
    /// <summary>Starts the scan without blocking the request. Progress arrives over SignalR.</summary>
    public void Enqueue(Guid scanId) => _ = Task.Run(() => RunAsync(scanId));

    private async Task RunAsync(Guid scanId)
    {
        var group = scanId.ToString();
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrcheDbContext>();

        var scan = await db.Scans.FindAsync(scanId);
        if (scan is null) return;

        var module = modules.Get(scan.Module);
        if (module is null)
        {
            await Fail(db, scan, group, $"unknown module '{scan.Module}'");
            return;
        }
        if (!module.CheckInstalled())
        {
            await Fail(db, scan, group, $"'{scan.Module}' is not installed or not on PATH");
            return;
        }

        var domain = TargetParser.AsDomain(scan.Input);
        if (domain is null)
        {
            await Fail(db, scan, group, $"'{scan.Input}' is not a domain subfinder can scan");
            return;
        }

        scan.Status = ScanStatus.Running;
        await db.SaveChangesAsync();
        await hub.Clients.Group(group).SendAsync("stage", new { status = "running", module = scan.Module });

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        try
        {
            await foreach (var line in module.RunAsync(domain))
            {
                var value = line.Trim();
                if (value.Length == 0 || !seen.Add(value)) continue;

                var asset = new Asset { ScanId = scan.Id, TargetId = scan.TargetId, Type = "subdomain", Value = value };
                db.Assets.Add(asset);
                await db.SaveChangesAsync();
                await hub.Clients.Group(group).SendAsync("asset", new { asset.Value, asset.Type, asset.DiscoveredAt });
            }

            scan.Status = ScanStatus.Done;
            scan.FinishedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            await hub.Clients.Group(group).SendAsync("done", new { count = seen.Count, status = "done" });
        }
        catch (Exception ex)
        {
            log.LogError(ex, "scan {ScanId} failed", scanId);
            await Fail(db, scan, group, ex.Message);
        }
    }

    private async Task Fail(OrcheDbContext db, Scan scan, string group, string message)
    {
        scan.Status = ScanStatus.Failed;
        scan.Error = message;
        scan.FinishedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        await hub.Clients.Group(group).SendAsync("done", new { status = "failed", error = message });
    }
}
