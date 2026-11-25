# Port roadmap

Porting the worthwhile parts of XPFarm (Go) into this C# .NET + React codebase.
What's reused is lifted idea-for-idea; what's dropped didn't earn its complexity here.

## Done — desktop app + vertical slice
- [x] **Targets (workspaces):** every scan/asset belongs to a Target with its own scope; scope guard blocks out-of-scope scans; target switcher + management UI.
- [x] Tauri 2 desktop shell with the ASP.NET Core API bundled as a sidecar (starts/stops with the app).
- [x] Full UI in React: Dashboard, New scan, Scan (live), Assets, Findings, Attack graph, Report — Minehub-inspired theme.
- [x] In-app tool installer: Settings downloads scanner binaries from ProjectDiscovery GitHub releases into a managed bin dir (no Go needed); modules resolve from there or PATH.

- [x] Canonical `Finding` model, `Severity`, `Fingerprint` (dedupe), `TargetParser` — ported from `internal/normalization/model` + `dedupe`.
- [x] `IScanModule` + `ProcessRunner` + `SubfinderModule` — ported from `internal/modules`.
- [x] `NormalizationPipeline` (adapt → enrich → fingerprint → dedupe → group) with a nuclei adapter stub.
- [x] ASP.NET Core API + SignalR live progress + EF Core/SQLite persistence.
- [x] React UI: target → scan → live subdomains → table.

## Next — more tools behind the same interface
- [ ] `HttpxModule`, `NaabuModule`, `NmapModule`, `NucleiModule`, `KatanaModule` (each an `IScanModule`).
- [ ] Wire `NucleiAdapter` into the pipeline so scans yield real findings, not just assets.
- [ ] Assets → scan graph (Cytoscape in React), matching XPFarm's graph view.

## Enrichment (pure HTTP clients — ports almost 1:1)
- [ ] EPSS, KEV (CISA), OSV, GreyNoise, InternetDB enrichers → `IEnricher` implementations.
- [ ] `ComputeTargetScore` attack-surface scoring — ported from `internal/core/scoring.go`.

## Later
- [ ] AI bug-bounty report generator (HackerOne/Bugcrowd templates).
- [ ] AI scan planner.
- [ ] Distributed workers (only if one machine isn't enough).

## Deliberately left out
- **Overlord** — the opencode-based AI agent suite (binary/APK/web analysis, exploit tooling). A separate product; not worth a rewrite.
- **Go plugin SDK** — .NET has its own extensibility story; revisit only if third parties need to extend Orche.
