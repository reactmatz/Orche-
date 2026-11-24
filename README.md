# Orche

Attack-surface recon platform — a C# .NET + React port of the good ideas from
[XPFarm](https://github.com/canuk40/xpfarm): wrap well-known security tools behind one UI,
normalize their findings, and show progress live.

This repo starts as a **vertical slice**: one tool (subfinder) end to end, proving the whole
architecture — target in, scan runs, subdomains stream into the UI live, results persisted.
The reusable core (the canonical `Finding` model, fingerprint/dedupe, normalization pipeline)
is already ported so the remaining tools plug in behind it.

## Stack

| Layer | Tech |
|---|---|
| API | ASP.NET Core 9 (minimal APIs) |
| Live progress | SignalR |
| Storage | EF Core + SQLite |
| Core logic | `Orche.Core` class library (no framework deps) |
| Frontend | React 18 + Vite + TypeScript |

## Layout

```
backend/
  Orche.sln
  src/Orche.Core/          # domain + normalization (ported from XPFarm, framework-free)
    Findings/              # Finding, Severity, Fingerprint, TargetParser
    Modules/               # IScanModule, ProcessRunner, SubfinderModule, registry
    Normalization/         # adapters, enrichers, pipeline (adapt → enrich → dedupe → group)
  src/Orche.Api/           # ASP.NET Core: EF Core, SignalR hub, scan runner, endpoints
frontend/                  # React + Vite UI
```

## Run it

**Prerequisites:** [.NET 9 SDK](https://dotnet.microsoft.com/download), Node 18+, and
[subfinder](https://github.com/projectdiscovery/subfinder) on your PATH
(`go install github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest`).

```bash
# 1. backend  → http://localhost:5174
cd backend
dotnet run --project src/Orche.Api

# 2. frontend → http://localhost:5173  (proxies /api and /hubs to the backend)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173, type a domain (e.g. `example.com`), press **Start scan**, and
the subdomains appear as subfinder finds them.

> Only scan assets you own or are explicitly authorized to test.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/modules` | Registered tools and whether each is installed |
| `POST` | `/api/scans` | `{ target, module? }` → starts a scan, returns `{ id }` |
| `GET` | `/api/scans` | Recent scans |
| `GET` | `/api/scans/{id}` | One scan with its discovered assets |
| WS | `/hubs/scan` | SignalR: `stage`, `asset`, `done` events per scan |

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for what maps from XPFarm and the order to port it in.
