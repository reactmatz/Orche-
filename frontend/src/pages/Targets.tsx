import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { IconPlus } from "../ui/icons";
import { api } from "../lib/api";
import { useTargets } from "../lib/targets";

export function Targets() {
  const { targets, active, error: loadError, setActive, refresh } = useTargets();
  const nav = useNavigate();
  const [open, setOpen] = useState(targets.length === 0);
  const [name, setName] = useState("");
  const [scope, setScope] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    if (!name.trim() || busy) return;
    setBusy(true); setError(null);
    try {
      const { id } = await api.createTarget(name.trim(), scope.trim(), note.trim());
      await refresh();
      setActive(id);
      setName(""); setScope(""); setNote(""); setOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  async function remove(id: string, label: string) {
    if (!confirm(`Delete target "${label}" and all its scans and assets?`)) return;
    await api.deleteTarget(id).catch(() => {});
    await refresh();
  }

  return (
    <>
      <TopBar title="Targets" sub="Each target is a separate engagement — its own scans, assets and findings">
        <button className="btn primary" onClick={() => setOpen((o) => !o)}><IconPlus size={16} /> New target</button>
      </TopBar>
      <div className="body" style={{ maxWidth: 820, display: "flex", flexDirection: "column", gap: 18 }}>
        {open && (
          <div className="card" style={{ padding: 22 }}>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 14 }}>NEW TARGET</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="faint" style={{ fontSize: 12, display: "block", marginBottom: 6 }}>Name</label>
                <input className="input" style={{ height: 42, fontSize: 14 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme bug bounty" autoFocus />
              </div>
              <div>
                <label className="faint" style={{ fontSize: 12, display: "block", marginBottom: 6 }}>Scope — in-scope roots, one per line</label>
                <textarea className="input mono" style={{ height: 92, padding: 12, fontSize: 13, resize: "vertical" }} value={scope} onChange={(e) => setScope(e.target.value)} placeholder={"example.com\n*.example.org"} />
                <div className="faint" style={{ fontSize: 11.5, marginTop: 6 }}>Scans outside these roots are blocked. Leave empty to allow anything.</div>
              </div>
              <div>
                <label className="faint" style={{ fontSize: 12, display: "block", marginBottom: 6 }}>Note (optional)</label>
                <input className="input" style={{ height: 42, fontSize: 14 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Program link, rules, payout tiers…" />
              </div>
              {error && <div className="toast err">{error}</div>}
              <div className="row" style={{ gap: 10 }}>
                <button className="btn primary" disabled={!name.trim() || busy} onClick={create}>{busy ? "Creating…" : "Create target"}</button>
                {targets.length > 0 && <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>}
              </div>
            </div>
          </div>
        )}

        {loadError && <div className="toast err">Couldn't load targets: {loadError} — is the backend running?</div>}
        <div className="card" style={{ overflow: "hidden" }}>
          {targets.length === 0 && !open && <div className="faint" style={{ padding: "22px 18px", fontSize: 13 }}>No targets yet — create one to start.</div>}
          {targets.map((t, i) => (
            <div key={t.id} className="row" style={{ gap: 14, padding: "16px 18px", borderBottom: i < targets.length - 1 ? "1px solid var(--line)" : "none" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: t.id === active?.id ? "var(--brand)" : "var(--faint)", flex: "0 0 8px" }} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{t.name}</div>
                <div className="faint mono" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.scope.split("\n").filter(Boolean).join(" · ") || "no scope set"}</div>
              </div>
              <span className="faint" style={{ fontSize: 12, width: 120, textAlign: "right" }}>{t.assets} assets · {t.scans} scans</span>
              {t.id === active?.id
                ? <span className="btn ghost" style={{ cursor: "default", height: 34 }}>Active</span>
                : <button className="btn ghost" style={{ height: 34 }} onClick={() => { setActive(t.id); nav("/"); }}>Open</button>}
              <button className="btn ghost" style={{ height: 34, width: 34, padding: 0, color: "var(--crit)" }} aria-label={`Delete ${t.name}`} onClick={() => remove(t.id, t.name)}>🗑</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
