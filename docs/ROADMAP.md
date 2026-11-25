# Port roadmap

Porting the worthwhile parts of XPFarm (Go) into this C# .NET + React codebase.
What's reused is lifted idea-for-idea; what's dropped didn't earn its complexity here.

## Done — desktop app + vertical slice
- [x] **Targets (workspaces):** every scan/asset belongs to a Target with its own scope; scope guard blocks out-of-scope scans; target switcher + management UI.
- [x] Tauri 2 desktop shell with the ASP.NET Core API bundled as a sidecar (starts/stops with the app).
- [x] Full UI in React: Dashboard, New scan, Scan (live), Assets, Findings, Attack graph, Report — Minehub-inspired theme.
- [x] In-app tool installer: Settings downloads scanner binaries from ProjectDiscovery GitHub releases into a managed bin dir (no Go needed); modules resolve from there or PATH.
- [x] **Chained pipeline:** subfinder → httpx → naabu → nuclei, with per-stage live events, host enrichment (status/title/tech/ports) and persisted nuclei findings; stages skip when their tool is missing.
- [x] **Scan history:** every scan is saved per target and reopenable from the Scans tab; Findings page shows real nuclei results (sample until a scan produces some).

- [x] Canonical `Finding` model, `Severity`, `Fingerprint` (dedupe), `TargetParser` — ported from `internal/normalization/model` + `dedupe`.
- [x] `IScanModule` + `ProcessRunner` + `SubfinderModule` — ported from `internal/modules`.
- [x] `NormalizationPipeline` (adapt → enrich → fingerprint → dedupe → group) with a nuclei adapter stub.
- [x] ASP.NET Core API + SignalR live progress + EF Core/SQLite persistence.
- [x] React UI: target → scan → live subdomains → table.

- [x] **Triage workflow:** findings have state (open/confirmed/reported/duplicate/false-positive), note and star; filter by severity/state; delete; export findings to .md/.csv; Report built from a (starred) finding + its note.
- [x] **Scan control & profiles:** real Stop (cancels the running tools), delete scan from history, and vuln-hunting profiles (full / critical / CVE / takeover / exposure / misconfig / panels) that tune the nuclei stage.

## Next
- [ ] katana crawling stage; nmap as a deeper port/service option.
- [ ] Run the normalization pipeline (dedupe/enrich) over nuclei findings instead of storing raw.
- [ ] Assets → scan graph (Cytoscape in React), matching XPFarm's graph view.
- [ ] Evidence board: save interesting request/response blocks; export scope to Burp/Caido.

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
