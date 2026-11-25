using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Scanning;
using Orche.Core.Findings;
using Orche.Core.Modules;

namespace Orche.Api.Endpoints;

public static class ScanEndpoints
{
    public sealed record CreateTargetRequest(string Name, string? Scope, string? Note);
    public sealed record UpdateTargetRequest(string? Name, string? Scope, string? Note);
    public sealed record CreateScanRequest(Guid TargetId, string Input, string? Module, string? Preset);
    public sealed record PatchFindingRequest(string? State, string? Note, bool? Starred);

    public static void MapOrcheEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        // ---- tools ----
        api.MapGet("/modules", (ModuleRegistry modules) =>
            Results.Ok(modules.All.Select(m => new { m.Name, m.Description, installed = m.CheckInstalled() })));

        // Installable scanner tools and their status.
        api.MapGet("/tools", (ToolInstaller inst) => Results.Ok(inst.List()));

        api.MapPost("/tools/{name}/install", async (string name, ToolInstaller inst) =>
        {
            try { return Results.Ok(new { name, version = await inst.InstallAsync(name) }); }
            catch (Exception ex) { return Results.BadRequest(new { error = ex.Message }); }
        });

        api.MapPost("/tools/install-all", async (ToolInstaller inst) =>
        {
            var results = new List<object>();
            foreach (var t in ToolInstaller.Catalog)
            {
                try { results.Add(new { name = t.Name, ok = true, version = await inst.InstallAsync(t.Name) }); }
                catch (Exception ex) { results.Add(new { name = t.Name, ok = false, error = ex.Message }); }
            }
            return Results.Ok(results);
        });

        // ---- targets (workspaces) ----
        api.MapGet("/targets", async (OrcheDbContext db) =>
        {
            var targets = await db.Targets.OrderByDescending(t => t.CreatedAt).ToListAsync();
            var scanCounts = await db.Scans.GroupBy(s => s.TargetId)
                .Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
            var assetCounts = await db.Assets.GroupBy(a => a.TargetId)
                .Select(g => new { g.Key, C = g.Count() }).ToDictionaryAsync(x => x.Key, x => x.C);
            return Results.Ok(targets.Select(t => new
            {
                t.Id, t.Name, t.Scope, t.Note, t.CreatedAt,
                scans = scanCounts.GetValueOrDefault(t.Id),
                assets = assetCounts.GetValueOrDefault(t.Id),
            }));
        });

        api.MapPost("/targets", async (CreateTargetRequest req, OrcheDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Name))
                return Results.BadRequest(new { error = "name is required" });
            var target = new Target { Name = req.Name.Trim(), Scope = (req.Scope ?? "").Trim(), Note = (req.Note ?? "").Trim() };
            db.Targets.Add(target);
            await db.SaveChangesAsync();
            return Results.Created($"/api/targets/{target.Id}", new { target.Id });
        });

        api.MapGet("/targets/{id:guid}", async (Guid id, OrcheDbContext db) =>
        {
            var t = await db.Targets.FindAsync(id);
            return t is null ? Results.NotFound() : Results.Ok(new { t.Id, t.Name, t.Scope, t.Note, t.CreatedAt, roots = Scope.Parse(t.Scope) });
        });

        api.MapPut("/targets/{id:guid}", async (Guid id, UpdateTargetRequest req, OrcheDbContext db) =>
        {
            var t = await db.Targets.FindAsync(id);
            if (t is null) return Results.NotFound();
            if (req.Name is not null) t.Name = req.Name.Trim();
            if (req.Scope is not null) t.Scope = req.Scope.Trim();
            if (req.Note is not null) t.Note = req.Note.Trim();
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapDelete("/targets/{id:guid}", async (Guid id, OrcheDbContext db) =>
        {
            var t = await db.Targets.FindAsync(id);
            if (t is null) return Results.NotFound();
            db.Targets.Remove(t);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        // Scans and assets for one target.
        api.MapGet("/targets/{id:guid}/scans", async (Guid id, OrcheDbContext db) =>
            Results.Ok(await db.Scans.Where(s => s.TargetId == id).OrderByDescending(s => s.CreatedAt).Take(100)
                .Select(s => new { s.Id, s.Input, s.Module, status = s.Status.ToString(), s.CreatedAt, s.FinishedAt, count = s.Assets.Count })
                .ToListAsync()));

        api.MapGet("/targets/{id:guid}/assets", async (Guid id, OrcheDbContext db) =>
        {
            var assets = await db.Assets.Where(a => a.TargetId == id).ToListAsync();
            var latest = assets.GroupBy(a => a.Value)
                .Select(g => g.OrderByDescending(a => a.DiscoveredAt).First())
                .OrderBy(a => a.Value)
                .Select(a => new { a.Value, a.Type, a.Live, a.Status, a.Title, a.Tech, a.Url, a.Ports, a.DiscoveredAt });
            return Results.Ok(latest);
        });

        api.MapGet("/targets/{id:guid}/findings", async (Guid id, OrcheDbContext db) =>
            Results.Ok(await db.Findings.Where(f => f.TargetId == id)
                .Select(f => new { f.Id, f.Host, f.Title, f.Severity, f.TemplateId, f.Cwe, f.Cve, f.MatchedAt, f.State, f.Note, f.Starred, f.CreatedAt })
                .ToListAsync()));

        // Triage a finding: change state, note or star.
        api.MapMethods("/findings/{id:guid}", new[] { "PATCH" }, async (Guid id, PatchFindingRequest req, OrcheDbContext db) =>
        {
            var f = await db.Findings.FindAsync(id);
            if (f is null) return Results.NotFound();
            if (req.State is not null) f.State = req.State.Trim();
            if (req.Note is not null) f.Note = req.Note;
            if (req.Starred is not null) f.Starred = req.Starred.Value;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapDelete("/findings/{id:guid}", async (Guid id, OrcheDbContext db) =>
        {
            var f = await db.Findings.FindAsync(id);
            if (f is null) return Results.NotFound();
            db.Findings.Remove(f);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        // ---- scans ----
        api.MapPost("/scans", async (CreateScanRequest req, OrcheDbContext db, ScanRunner runner) =>
        {
            if (string.IsNullOrWhiteSpace(req.Input))
                return Results.BadRequest(new { error = "input is required" });
            var target = await db.Targets.FindAsync(req.TargetId);
            if (target is null) return Results.BadRequest(new { error = "unknown target" });
            if (!Scope.Contains(target.Scope, req.Input))
                return Results.BadRequest(new { error = $"'{req.Input}' is outside this target's scope" });

            var scan = new Scan
            {
                TargetId = target.Id,
                Input = req.Input.Trim(),
                Module = string.IsNullOrWhiteSpace(req.Module) ? "pipeline" : req.Module!.Trim(),
                Preset = string.IsNullOrWhiteSpace(req.Preset) ? "full" : req.Preset!.Trim(),
            };
            db.Scans.Add(scan);
            await db.SaveChangesAsync();
            runner.Enqueue(scan.Id);
            return Results.Created($"/api/scans/{scan.Id}", new { scan.Id });
        });

        api.MapGet("/scans/{id:guid}", async (Guid id, OrcheDbContext db) =>
        {
            var scan = await db.Scans.Include(s => s.Assets).FirstOrDefaultAsync(s => s.Id == id);
            if (scan is null) return Results.NotFound();
            var findings = await db.Findings.Where(f => f.ScanId == id)
                .Select(f => new { f.Host, f.Title, f.Severity, f.TemplateId, f.Cwe, f.Cve, f.MatchedAt }).ToListAsync();
            return Results.Ok(new
            {
                scan.Id, scan.TargetId, input = scan.Input, scan.Module, status = scan.Status.ToString(), scan.Error,
                scan.CreatedAt, scan.FinishedAt,
                assets = scan.Assets.OrderBy(a => a.Value).Select(a => new { a.Value, a.Type, a.Live, a.Status, a.Title, a.Tech, a.Url, a.Ports, a.DiscoveredAt }),
                findings,
            });
        });

        api.MapPost("/scans/{id:guid}/stop", (Guid id, ScanControl control) =>
            control.Stop(id) ? Results.Ok(new { stopped = true }) : Results.Ok(new { stopped = false }));

        api.MapDelete("/scans/{id:guid}", async (Guid id, OrcheDbContext db, ScanControl control) =>
        {
            var scan = await db.Scans.FindAsync(id);
            if (scan is null) return Results.NotFound();
            control.Stop(id);
            db.Scans.Remove(scan);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
