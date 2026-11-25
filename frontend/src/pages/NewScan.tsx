import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconPlay } from "../ui/icons";
import { api } from "../lib/api";
import { useTargets } from "../lib/targets";

interface Preset { id: string; name: string; desc: string; }
const PRESETS: Preset[] = [
  { id: "full", name: "Full pipeline", desc: "All nuclei templates — broadest coverage" },
  { id: "critical", name: "Critical & high", desc: "Only critical/high severity — triage fast" },
  { id: "cve", name: "Known CVEs", desc: "Match known, catalogued vulnerabilities" },
  { id: "takeover", name: "Subdomain takeover", desc: "Dangling records pointing to unclaimed hosts" },
  { id: "exposure", name: "Exposures & secrets", desc: "Exposed configs, backups, files, tokens" },
  { id: "misconfig", name: "Misconfigurations", desc: "Server and app misconfigurations" },
  { id: "panels", name: "Login panels", desc: "Exposed admin/login panels" },
];

interface Mod { id: string; name: string; desc: string; on: boolean; ready: boolean; }
const MODULES: Mod[] = [
  { id: "subfinder", name: "subfinder", desc: "Passive subdomain discovery", on: true, ready: true },
  { id: "httpx", name: "httpx", desc: "Probe live hosts, titles, tech", on: true, ready: false },
  { id: "naabu", name: "naabu", desc: "Fast port scan on live hosts", on: true, ready: false },
  { id: "nuclei", name: "nuclei", desc: "Template-based vulnerability scan", on: true, ready: false },
  { id: "katana", name: "katana", desc: "Crawl and map endpoints", on: false, ready: false },
];

export function NewScan() {
  const { active } = useTargets();
  const nav = useNavigate();
  const firstRoot = active?.scope.split(/[\n,]/).map((s) => s.trim().replace(/^\*\./, "")).filter(Boolean)[0] ?? "";
  const [target, setTarget] = useState(firstRoot);
  const [preset, setPreset] = useState("full");
  const [mods, setMods] = useState(MODULES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!active) return <EmptyTarget title="New scan" />;

  const enabled = mods.filter((m) => m.on).length;
  const toggle = (id: string) => setMods((p) => p.map((m) => (m.id === id ? { ...m, on: !m.on } : m)));

  async function launch() {
    const t = target.trim();
    if (!t || busy || !active) return;
    setBusy(true); setError(null);
    try {
      const { id } = await api.startScan(active.id, t, preset);
      nav(`/scan/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar title="New scan" sub={`${active.name} · configure a recon pipeline and launch it`} />
      <div className="body" style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 20, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card" style={{ padding: 22 }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 10 }}>TARGET HOST</div>
            <input className="input mono" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="example.com" autoFocus spellCheck={false} onKeyDown={(e) => e.key === "Enter" && launch()} />
            <div className="faint" style={{ fontSize: 12, marginTop: 11 }}>
              {active.scope.trim() ? <>Must be within scope: <span className="mono">{active.scope.split("\n").filter(Boolean).join(", ")}</span></> : "No scope set on this target — anything is allowed."}
            </div>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 14 }}>PROFILE</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {PRESETS.map((p) => (
                <button key={p.id} onClick={() => setPreset(p.id)} style={{ textAlign: "left", padding: "12px 14px", borderRadius: 11, cursor: "pointer", background: preset === p.id ? "rgba(47,212,189,.1)" : "var(--bg)", border: `1px solid ${preset === p.id ? "rgba(47,212,189,.4)" : "var(--line)"}`, color: "inherit" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: preset === p.id ? "var(--brand)" : "var(--text)" }}>{p.name}</div>
                  <div className="faint" style={{ fontSize: 11.5, marginTop: 2 }}>{p.desc}</div>
                </button>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 11.5, marginTop: 10 }}>The profile tunes which nuclei templates run. Recon (subfinder → httpx → naabu) runs regardless.</div>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
              <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3 }}>PIPELINE</div>
              <span className="faint" style={{ fontSize: 11.5 }}>runs top to bottom</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {mods.map((m, i) => (
                <div key={m.id} className="row" style={{ gap: 13, padding: "13px 15px", background: "var(--bg)", border: `1px solid ${m.on ? "rgba(47,212,189,.2)" : "var(--line)"}`, borderRadius: 11, opacity: m.on ? 1 : .6 }}>
                  <span className="mono" style={{ width: 34, height: 34, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: m.on ? "rgba(47,212,189,.14)" : "rgba(217,223,228,.07)", color: m.on ? "var(--brand)" : "var(--faint)" }}>{String(i + 1).padStart(2, "0")}</span>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}><span style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</span>{!m.ready && <span className="faint" style={{ fontSize: 10.5, border: "1px solid var(--line-2)", borderRadius: 5, padding: "1px 6px" }}>soon</span>}</div>
                    <div className="faint" style={{ fontSize: 12 }}>{m.desc}</div>
                  </div>
                  <button className={`toggle ${m.on ? "on" : ""}`} role="switch" aria-checked={m.on} aria-label={`Toggle ${m.name}`} onClick={() => toggle(m.id)}><span /></button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, position: "sticky", top: 0 }}>
          <div className="card" style={{ padding: 22 }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 16 }}>OPTIONS</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
              <Opt label="Enrich (EPSS, KEV, OSV)" />
              <Opt label="Notify on critical" />
            </div>
          </div>
          <div className="card" style={{ padding: 22 }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 14 }}>SUMMARY</div>
            <Line k="Modules" v={`${enabled} enabled`} />
            <Line k="Profile" v={PRESETS.find((p) => p.id === preset)?.name ?? preset} />
            <Line k="Output" v="assets + findings" last />
            {error && <div className="toast err" style={{ marginBottom: 12 }}>{error}</div>}
            <button className="btn primary" style={{ width: "100%", height: 46, fontSize: 14 }} disabled={!target.trim() || busy} onClick={launch}>
              <IconPlay /> {busy ? "Launching…" : "Launch scan"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function Opt({ label }: { label: string }) {
  const [on, setOn] = useState(true);
  return (
    <div className="row" style={{ justifyContent: "space-between" }}>
      <span style={{ fontSize: 13 }}>{label}</span>
      <button className={`toggle ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={() => setOn(!on)}><span /></button>
    </div>
  );
}
function Line({ k, v, last }: { k: string; v: string; last?: boolean }) {
  return <div className="row" style={{ justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderBottom: last ? "1px solid var(--line)" : "none", marginBottom: last ? 14 : 0 }}><span className="muted">{k}</span><span style={{ fontWeight: 600 }}>{v}</span></div>;
}
