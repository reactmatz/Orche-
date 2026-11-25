import { useEffect, useState } from "react";
import { TopBar } from "../ui/Shell";
import { IconDownload } from "../ui/icons";
import { api, type ToolInfo } from "../lib/api";

export function Settings() {
  const [tools, setTools] = useState<ToolInfo[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [rowErr, setRowErr] = useState<Record<string, string>>({});
  const [all, setAll] = useState(false);

  const load = () => api.tools().then(setTools).catch((e) => setErr(String(e)));
  useEffect(() => { load(); }, []);

  async function install(name: string) {
    setBusy((b) => ({ ...b, [name]: true })); setRowErr((e) => ({ ...e, [name]: "" }));
    try { await api.installTool(name); await load(); }
    catch (e) { setRowErr((er) => ({ ...er, [name]: e instanceof Error ? e.message : String(e) })); }
    finally { setBusy((b) => ({ ...b, [name]: false })); }
  }

  async function installAll() {
    setAll(true); setRowErr({});
    try {
      const res = await api.installAll();
      const errs: Record<string, string> = {};
      for (const r of res) if (!r.ok && r.error) errs[r.name] = r.error;
      setRowErr(errs);
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setAll(false); }
  }

  const missing = tools.filter((t) => !t.installed).length;

  return (
    <>
      <TopBar title="Settings" sub="Scanner tools — install and manage">
        <button className="btn primary" disabled={all || missing === 0} onClick={installAll}>
          <IconDownload size={15} /> {all ? "Installing…" : missing === 0 ? "All installed" : `Install all (${missing})`}
        </button>
      </TopBar>
      <div className="body" style={{ maxWidth: 740 }}>
        <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 12 }}>SCANNER TOOLS</div>
        {err && <div className="toast err">{err} — is the backend running?</div>}
        <div className="card" style={{ overflow: "hidden" }}>
          {tools.length === 0 && !err && <div className="faint" style={{ padding: "18px 16px", fontSize: 13 }}>Loading…</div>}
          {tools.map((t, i) => (
            <div key={t.name} style={{ padding: "15px 16px", borderBottom: i < tools.length - 1 ? "1px solid var(--line)" : "none" }}>
              <div className="row" style={{ gap: 12 }}>
                <div className="grow">
                  <div className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>{t.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{t.description}{t.hint ? ` · ${t.hint}` : ""}</div>
                </div>
                {t.installed ? (
                  <span className="row" style={{ gap: 7, fontSize: 12, fontWeight: 600, color: "var(--brand)" }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--brand)" }} />
                    {t.managed ? "Installed" : "On PATH"}
                  </span>
                ) : (
                  <button className="btn ghost" style={{ height: 34 }} disabled={busy[t.name] || all} onClick={() => install(t.name)}>
                    <IconDownload size={14} /> {busy[t.name] ? "Installing…" : "Install"}
                  </button>
                )}
              </div>
              {rowErr[t.name] && <div className="toast err" style={{ marginTop: 8, fontSize: 12 }}>{rowErr[t.name]}</div>}
            </div>
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 14 }}>
          Tools are downloaded from the official ProjectDiscovery GitHub releases into <span className="mono">%LOCALAPPDATA%\Orche\bin</span>. Orche runs them from there, so you don't need Go on PATH.
        </div>
      </div>
    </>
  );
}
