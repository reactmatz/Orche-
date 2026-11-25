using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Hubs;
using Orche.Core.Findings;
using Orche.Core.Modules;

namespace Orche.Api.Scanning;

/// <summary>
/// Runs the recon pipeline for a scan in the background: subfinder → httpx → naabu → nuclei.
/// Each stage that has its tool installed runs on the previous stage's output; missing tools are
/// skipped. Progress (stage, log, asset, finding) streams to the scan's SignalR group.
/// </summary>
public sealed class ScanRunner(
    IServiceScopeFactory scopeFactory,
    IHubContext<ScanHub> hub,
    ScanControl control,
    ILogger<ScanRunner> log)
{
    public void Enqueue(Guid scanId) => _ = Task.Run(() => RunAsync(scanId));

    // Vuln-hunting profiles → extra nuclei flags.
    private static string[] PresetArgs(string preset) => preset switch
    {
        "cve" => new[] { "-tags", "cve" },
        "takeover" => new[] { "-tags", "takeover" },
        "exposure" => new[] { "-tags", "exposure,config,backup,files" },
        "misconfig" => new[] { "-tags", "misconfiguration,misconfig" },
        "critical" => new[] { "-severity", "critical,high" },
        "panels" => new[] { "-tags", "panel,login,exposed-panels" },
        _ => Array.Empty<string>(),
    };

    private async Task RunAsync(Guid scanId)
    {
        var group = scanId.ToString();
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrcheDbContext>();

        var scan = await db.Scans.FindAsync(scanId);
        if (scan is null) return;

        Task Stage(string name, string status, object? extra = null) =>
            hub.Clients.Group(group).SendAsync("stage", new { name, status, extra });
        Task Log(string tool, string line) =>
            hub.Clients.Group(group).SendAsync("log", new { tool, line });

        var domain = TargetParser.AsDomain(scan.Input);
        if (domain is null) { await Fail(db, hub, scan, group, $"'{scan.Input}' is not a scannable domain"); return; }
        if (!ToolPaths.Installed("subfinder")) { await Fail(db, hub, scan, group, "subfinder is not installed — add it in Settings"); return; }

        var ct = control.Register(scanId);
        scan.Status = ScanStatus.Running;
        await db.SaveChangesAsync();
        await hub.Clients.Group(group).SendAsync("started", new { scan.Module });

        var findings = 0;
        try
        {
            // ---- 1. subfinder ----
            await Stage("subfinder", "running");
            var hosts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { domain };
            await foreach (var raw in ProcessRunner.StreamLinesAsync(ToolPaths.Resolve("subfinder"), new[] { "-d", domain, "-silent" }, ct))
            {
                var host = raw.Trim().ToLowerInvariant();
                if (host.Length == 0 || !hosts.Add(host)) continue;
                db.Assets.Add(new Asset { ScanId = scan.Id, TargetId = scan.TargetId, Type = "subdomain", Value = host });
                await db.SaveChangesAsync();
                await hub.Clients.Group(group).SendAsync("asset", new { value = host });
                await Log("subfinder", host);
            }
            await Stage("subfinder", "done", new { count = hosts.Count });

            var assetByHost = await db.Assets.Where(a => a.ScanId == scan.Id).ToDictionaryAsync(a => a.Value, StringComparer.OrdinalIgnoreCase);
            Asset? Find(string host) => assetByHost.GetValueOrDefault(host.ToLowerInvariant());

            // ---- 2. httpx (liveness + metadata) ----
            var live = new List<string>();
            var urlByHost = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (ToolPaths.Installed("httpx"))
            {
                await Stage("httpx", "running");
                var listFile = WriteList(hosts);
                try
                {
                    await foreach (var line in ProcessRunner.StreamLinesAsync(ToolPaths.Resolve("httpx"), new[] { "-l", listFile, "-silent", "-json", "-nc" }, ct))
                    {
                        if (!TryJson(line, out var el)) continue;
                        var host = (Str(el, "input") ?? Str(el, "host") ?? "").Split("://")[^1].Split('/')[0].Split(':')[0].ToLowerInvariant();
                        if (host.Length == 0) continue;
                        var url = Str(el, "url");
                        var status = el.TryGetProperty("status_code", out var sc) && sc.ValueKind == JsonValueKind.Number ? sc.GetInt32() : (int?)null;
                        var title = Str(el, "title");
                        var tech = Tech(el);
                        if (Find(host) is { } a)
                        {
                            a.Live = true; a.Status = status; a.Title = title; a.Tech = tech; a.Url = url; a.Type = "host";
                        }
                        if (!live.Contains(host)) live.Add(host);
                        if (url is not null) urlByHost[host] = url;
                        await Log("httpx", $"{host} [{status?.ToString() ?? "-"}] {title ?? ""}".Trim());
                    }
                    await db.SaveChangesAsync();
                    await Stage("httpx", "done", new { count = live.Count });
                }
                finally { Try(() => File.Delete(listFile)); }
            }
            else { await Stage("httpx", "skipped"); live = hosts.ToList(); }

            // ---- 3. naabu (ports) ----
            if (ToolPaths.Installed("naabu") && live.Count > 0)
            {
                await Stage("naabu", "running");
                var listFile = WriteList(live);
                var ports = new Dictionary<string, List<string>>(StringComparer.OrdinalIgnoreCase);
                try
                {
                    await foreach (var line in ProcessRunner.StreamLinesAsync(ToolPaths.Resolve("naabu"), new[] { "-l", listFile, "-silent" }, ct))
                    {
                        var parts = line.Trim().Split(':');
                        if (parts.Length != 2) continue;
                        var host = parts[0].ToLowerInvariant();
                        (ports.TryGetValue(host, out var ls) ? ls : ports[host] = new()).Add(parts[1]);
                        await Log("naabu", line.Trim());
                    }
                    foreach (var (host, ls) in ports)
                        if (Find(host) is { } a) a.Ports = string.Join(",", ls.Distinct());
                    await db.SaveChangesAsync();
                    await Stage("naabu", "done", new { count = ports.Values.Sum(l => l.Count) });
                }
                catch (Exception ex) when (ex is not OperationCanceledException) { await Stage("naabu", "failed", new { note = ex.Message }); }
                finally { Try(() => File.Delete(listFile)); }
            }
            else await Stage("naabu", "skipped");

            // ---- 4. nuclei (findings) ----
            if (ToolPaths.Installed("nuclei") && live.Count > 0)
            {
                await Stage("nuclei", "running");
                var targets = live.Select(h => urlByHost.GetValueOrDefault(h) ?? "https://" + h);
                var listFile = WriteList(targets);
                var nucleiArgs = new List<string> { "-l", listFile, "-silent", "-jsonl" };
                nucleiArgs.AddRange(PresetArgs(scan.Preset));
                try
                {
                    await foreach (var line in ProcessRunner.StreamLinesAsync(ToolPaths.Resolve("nuclei"), nucleiArgs, ct))
                    {
                        if (!TryJson(line, out var el)) continue;
                        var info = el.TryGetProperty("info", out var inf) ? inf : default;
                        var sev = Severity.Normalize(info.ValueKind == JsonValueKind.Object ? Str(info, "severity") : null);
                        var title = (info.ValueKind == JsonValueKind.Object ? Str(info, "name") : null) ?? Str(el, "template-id") ?? "finding";
                        var matched = Str(el, "matched-at") ?? Str(el, "host");
                        var host = (matched ?? "").Split("://")[^1].Split('/')[0].Split(':')[0];
                        var cls = info.ValueKind == JsonValueKind.Object && info.TryGetProperty("classification", out var c) ? c : default;
                        var f = new Data.Finding
                        {
                            ScanId = scan.Id, TargetId = scan.TargetId, Host = host, Title = title, Severity = sev,
                            TemplateId = Str(el, "template-id") ?? "", MatchedAt = matched,
                            Cwe = FirstOf(cls, "cwe-id"), Cve = FirstOf(cls, "cve-id"),
                        };
                        db.Findings.Add(f);
                        await db.SaveChangesAsync();
                        findings++;
                        await hub.Clients.Group(group).SendAsync("finding", new { f.Severity, f.Title, f.Host });
                        await Log("nuclei", $"[{sev}] {title} — {matched}");
                    }
                    await Stage("nuclei", "done", new { count = findings });
                }
                catch (Exception ex) when (ex is not OperationCanceledException) { await Stage("nuclei", "failed", new { note = ex.Message }); }
                finally { Try(() => File.Delete(listFile)); }
            }
            else await Stage("nuclei", "skipped");

            scan.Status = ScanStatus.Done;
            scan.FinishedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            await hub.Clients.Group(group).SendAsync("done", new { status = "done", assets = hosts.Count, findings });
        }
        catch (OperationCanceledException)
        {
            scan.Status = ScanStatus.Stopped;
            scan.Error = "stopped by user";
            scan.FinishedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync();
            await hub.Clients.Group(group).SendAsync("done", new { status = "stopped" });
        }
        catch (Exception ex)
        {
            log.LogError(ex, "scan {ScanId} failed", scanId);
            await Fail(db, hub, scan, group, ex.Message);
        }
        finally
        {
            control.Done(scanId);
        }
    }

    private static async Task Fail(OrcheDbContext db, IHubContext<ScanHub> hub, Scan scan, string group, string message)
    {
        scan.Status = ScanStatus.Failed;
        scan.Error = message;
        scan.FinishedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        await hub.Clients.Group(group).SendAsync("done", new { status = "failed", error = message });
    }

    // ---- helpers ----
    private static string WriteList(IEnumerable<string> lines)
    {
        var path = Path.Combine(Path.GetTempPath(), $"orche-{Guid.NewGuid():N}.txt");
        File.WriteAllLines(path, lines);
        return path;
    }
    private static void Try(Action a) { try { a(); } catch { /* best effort */ } }
    private static bool TryJson(string line, out JsonElement el)
    {
        el = default;
        var t = line.TrimStart();
        if (t.Length == 0 || t[0] != '{') return false;
        try { el = JsonDocument.Parse(t).RootElement.Clone(); return true; } catch { return false; }
    }
    private static string? Str(JsonElement el, string name) =>
        el.ValueKind == JsonValueKind.Object && el.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
    private static string? Tech(JsonElement el)
    {
        foreach (var key in new[] { "tech", "technologies" })
            if (el.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.Array)
                return string.Join(", ", v.EnumerateArray().Where(x => x.ValueKind == JsonValueKind.String).Select(x => x.GetString()));
        return null;
    }
    private static string? FirstOf(JsonElement cls, string name)
    {
        if (cls.ValueKind == JsonValueKind.Object && cls.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Array)
            return v.EnumerateArray().FirstOrDefault().ValueKind == JsonValueKind.String ? v.EnumerateArray().First().GetString() : null;
        return null;
    }
}
