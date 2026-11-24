using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Scanning;
using Orche.Core.Modules;

namespace Orche.Api.Endpoints;

public static class ScanEndpoints
{
    public sealed record CreateScanRequest(string Target, string? Module);

    public static void MapOrcheEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        // List the tools this instance can run.
        api.MapGet("/modules", (ModuleRegistry modules) =>
            Results.Ok(modules.All.Select(m => new { m.Name, m.Description, installed = m.CheckInstalled() })));

        // Start a scan. Returns immediately; progress streams over the /hubs/scan SignalR hub.
        api.MapPost("/scans", async (CreateScanRequest req, OrcheDbContext db, ScanRunner runner) =>
        {
            if (string.IsNullOrWhiteSpace(req.Target))
                return Results.BadRequest(new { error = "target is required" });

            var scan = new Scan { Target = req.Target.Trim(), Module = string.IsNullOrWhiteSpace(req.Module) ? "subfinder" : req.Module!.Trim() };
            db.Scans.Add(scan);
            await db.SaveChangesAsync();
            runner.Enqueue(scan.Id);
            return Results.Created($"/api/scans/{scan.Id}", new { scan.Id });
        });

        // Recent scans.
        api.MapGet("/scans", async (OrcheDbContext db) =>
            Results.Ok(await db.Scans.OrderByDescending(s => s.CreatedAt).Take(50)
                .Select(s => new { s.Id, s.Target, s.Module, status = s.Status.ToString(), s.CreatedAt, s.FinishedAt, count = s.Assets.Count })
                .ToListAsync()));

        // One scan with its assets.
        api.MapGet("/scans/{id:guid}", async (Guid id, OrcheDbContext db) =>
        {
            var scan = await db.Scans.Include(s => s.Assets).FirstOrDefaultAsync(s => s.Id == id);
            return scan is null
                ? Results.NotFound()
                : Results.Ok(new
                {
                    scan.Id, scan.Target, scan.Module, status = scan.Status.ToString(), scan.Error,
                    scan.CreatedAt, scan.FinishedAt,
                    assets = scan.Assets.OrderBy(a => a.Value).Select(a => new { a.Value, a.Type, a.DiscoveredAt }),
                });
        });
    }
}
