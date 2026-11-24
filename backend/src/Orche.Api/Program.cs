using Microsoft.EntityFrameworkCore;
using Orche.Api.Data;
using Orche.Api.Endpoints;
using Orche.Api.Hubs;
using Orche.Api.Scanning;
using Orche.Core.Modules;

var builder = WebApplication.CreateBuilder(args);

var conn = builder.Configuration.GetConnectionString("Default") ?? "Data Source=orche.db";
builder.Services.AddDbContext<OrcheDbContext>(o => o.UseSqlite(conn));

// Tool registry — register one module for the vertical slice; add more here as they are ported.
var modules = new ModuleRegistry();
modules.Register(new SubfinderModule());
builder.Services.AddSingleton(modules);
builder.Services.AddSingleton<ScanRunner>();

builder.Services.AddSignalR();

const string DevCors = "orche-dev";
builder.Services.AddCors(o => o.AddPolicy(DevCors, p => p
    .WithOrigins("http://localhost:5173")
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    scope.ServiceProvider.GetRequiredService<OrcheDbContext>().Database.EnsureCreated();

app.UseCors(DevCors);
app.MapOrcheEndpoints();
app.MapHub<ScanHub>("/hubs/scan");

app.Run();
