using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Endpoints;
using Orche.Api.Hubs;
using Orche.Api.Scanning;
using Orche.Core.Modules;

var builder = WebApplication.CreateBuilder(args);

// Bind to loopback on a fixed port so the Tauri sidecar and the Vite dev proxy can find it.
if (string.IsNullOrEmpty(builder.Configuration["urls"]) &&
    string.IsNullOrEmpty(Environment.GetEnvironmentVariable("ASPNETCORE_URLS")))
    builder.WebHost.UseUrls("http://127.0.0.1:5174");

// Keep the SQLite file in a stable per-user location, independent of the process working
// directory (which differs between `dotnet run` and the packaged Tauri sidecar).
var dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Orche");
Directory.CreateDirectory(dataDir);
var conn = builder.Configuration.GetConnectionString("Default")
           ?? $"Data Source={Path.Combine(dataDir, "orche.db")}";
builder.Services.AddDbContext<OrcheDbContext>(o => o.UseSqlite(conn));

// Tool registry — register one module for the vertical slice; add more here as they are ported.
var modules = new ModuleRegistry();
modules.Register(new SubfinderModule());
builder.Services.AddSingleton(modules);
builder.Services.AddSingleton<Orche.Api.Scanning.ScanControl>();
builder.Services.AddSingleton<ScanRunner>();

// In-app tool installer (downloads scanner binaries from GitHub releases).
builder.Services.AddHttpClient("github", c =>
{
    c.DefaultRequestHeaders.UserAgent.ParseAdd("Orche");
    c.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
    c.Timeout = TimeSpan.FromMinutes(5);
});
builder.Services.AddSingleton<Orche.Api.Scanning.ToolInstaller>();

builder.Services.AddSignalR();

// Allow the browser dev server and the Tauri webview (http://tauri.localhost on Windows,
// tauri://localhost elsewhere). SignalR needs AllowCredentials, so origins are matched explicitly.
const string DevCors = "orche-app";
builder.Services.AddCors(o => o.AddPolicy(DevCors, p => p
    .SetIsOriginAllowed(origin =>
    {
        if (origin.StartsWith("tauri://")) return true;
        return Uri.TryCreate(origin, UriKind.Absolute, out var u)
            && u.Host is "localhost" or "127.0.0.1" or "tauri.localhost";
    })
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<OrcheDbContext>().Database.EnsureCreated();

// Return the real error message as JSON so the UI can show it instead of a bare 500.
app.Use(async (ctx, next) =>
{
    try { await next(); }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "unhandled error on {Path}", ctx.Request.Path);
        if (!ctx.Response.HasStarted)
        {
            ctx.Response.StatusCode = 500;
            await ctx.Response.WriteAsJsonAsync(new { error = ex.Message });
        }
    }
});

app.UseCors(DevCors);
app.MapOrcheEndpoints();
app.MapHub<ScanHub>("/hubs/scan");

app.Run();
