# Orche

Attack-surface recon platform — a C# .NET + React port of the good ideas from
[XPFarm](https://github.com/canuk40/xpfarm): wrap well-known security tools behind one UI,
normalize their findings, and show progress live.

Orche is a **desktop app** (Tauri): the React UI runs in a native window and the ASP.NET Core
API ships inside it as a sidecar, so scans run locally — no server to host. The current slice
wires one tool (subfinder) end to end; the reusable core (the canonical `Finding` model,
fingerprint/dedupe, normalization pipeline) is already ported so the remaining tools plug in
behind it. The full UI (dashboard, scans, assets, findings, attack graph, reports) is in place.

## Stack

| Layer | Tech |
|---|---|
| Desktop shell | Tauri 2 (Rust) |
| API (sidecar) | ASP.NET Core 9 (minimal APIs) |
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
  src/pages/               # Dashboard, NewScan, ScanLive, Assets, Findings, Graph, Reports
  src-tauri/               # Tauri desktop shell (Rust) + API sidecar wiring
  scripts/publish-sidecar.mjs  # publishes the .NET API into src-tauri/binaries/
```

## Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download), Node 18+, and the
  [Rust toolchain](https://www.rust-lang.org/tools/install) (for Tauri).
- Tauri's OS deps — on Windows: **WebView2** (preinstalled on Win 11) and the
  **Visual Studio C++ Build Tools**. See the [Tauri prerequisites](https://tauri.app/start/prerequisites/).
- [subfinder](https://github.com/projectdiscovery/subfinder) on your PATH
  (`go install github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest`).

## Run the desktop app (dev)

```bash
cd frontend
npm install

# terminal A — the API (the dev shell doesn't bundle the sidecar)
dotnet run --project ../backend/src/Orche.Api     # → http://127.0.0.1:5174

# terminal B — the desktop app (opens the native window)
npm run desktop
```

## Build an installer

```bash
cd frontend
npm run sidecar        # publishes the .NET API into src-tauri/binaries/
npm run desktop:build  # bundles the app + sidecar → installer under src-tauri/target/release/bundle/
```

The packaged app starts the API sidecar itself and shuts it down on exit.

### Browser-only dev (no Rust)

```bash
cd backend && dotnet run --project src/Orche.Api      # :5174
cd frontend && npm install && npm run dev             # :5173
```

Type a domain (e.g. `example.com`), press **Launch scan**, and the subdomains stream in live.

> Only scan assets you own or are explicitly authorized to test.

## API

A **Target** is a workspace for one engagement — its own scans, assets and findings, with a
scope (in-scope roots). Scans outside a target's scope are rejected.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/modules` | Registered tools and whether each is installed |
| `GET` `POST` | `/api/targets` | List / create targets (`{ name, scope, note }`) |
| `GET` `PUT` `DELETE` | `/api/targets/{id}` | Read / update / delete a target |
| `GET` | `/api/targets/{id}/scans` | Scans in a target |
| `GET` | `/api/targets/{id}/assets` | Assets in a target |
| `POST` | `/api/scans` | `{ targetId, input, module? }` → starts a scan (scope-checked) |
| `GET` | `/api/scans/{id}` | One scan with its discovered assets |
| WS | `/hubs/scan` | SignalR: `stage`, `asset`, `done` events per scan |

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for what maps from XPFarm and the order to port it in.
