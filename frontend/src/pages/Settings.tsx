import { useEffect, useState } from "react";
import { TopBar } from "../ui/Shell";
import { api, type ModuleInfo } from "../lib/api";

export function Settings() {
  const [mods, setMods] = useState<ModuleInfo[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api.modules().then(setMods).catch((e) => setErr(String(e))); }, []);

  return (
    <>
      <TopBar title="Settings" sub="Tooling and environment" />
      <div className="body" style={{ maxWidth: 680 }}>
        <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 12 }}>SCANNER TOOLS</div>
        {err && <div className="toast err">{err} — is the backend running?</div>}
        <div className="card" style={{ overflow: "hidden" }}>
          {mods.length === 0 && !err && <div className="faint" style={{ padding: "18px 16px", fontSize: 13 }}>Loading…</div>}
          {mods.map((m, i) => (
            <div key={m.name} className="row" style={{ gap: 12, padding: "15px 16px", borderBottom: i < mods.length - 1 ? "1px solid var(--line)" : "none" }}>
              <div className="grow"><div className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</div><div className="faint" style={{ fontSize: 12 }}>{m.description}</div></div>
              <span className="row" style={{ gap: 7, fontSize: 12, fontWeight: 600, color: m.installed ? "var(--brand)" : "var(--faint)" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: m.installed ? "var(--brand)" : "var(--faint)" }} />
                {m.installed ? "Installed" : "Not on PATH"}
              </span>
            </div>
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 14 }}>Install missing tools (e.g. subfinder) and they appear here. The desktop app runs them locally.</div>
      </div>
    </>
  );
}
