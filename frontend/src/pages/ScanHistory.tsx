import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconPlus } from "../ui/icons";
import { api, type ScanSummary } from "../lib/api";
import { useTargets } from "../lib/targets";

const DOT: Record<string, string> = { Done: "var(--brand)", Failed: "var(--crit)", Running: "var(--med)", Queued: "var(--faint)", Stopped: "var(--faint)" };

/** Scan history for the active target — every scan stays here to reopen whenever you want. */
export function ScanHistory() {
  const { active } = useTargets();
  const nav = useNavigate();
  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [armed, setArmed] = useState<string | null>(null);

  const load = (id: string) => api.targetScans(id).then(setScans).catch(() => setScans([]));
  useEffect(() => { if (!active) return; setScans([]); load(active.id); }, [active?.id]);

  if (!active) return <EmptyTarget title="Scans" />;

  async function del(id: string) {
    if (armed !== id) { setArmed(id); setTimeout(() => setArmed((a) => (a === id ? null : a)), 3000); return; }
    setArmed(null);
    await api.deleteScan(id).catch(() => {});
    if (active) load(active.id);
  }

  return (
    <>
      <TopBar title="Scans" sub={`${active.name} · ${scans.length} saved`}>
        <Link to="/scan/new" className="btn primary"><IconPlus size={16} /> New scan</Link>
      </TopBar>
      <div className="body">
        <div className="card" style={{ overflow: "hidden" }}>
          {scans.length === 0 && <div className="faint" style={{ padding: "22px 18px", fontSize: 13 }}>No scans yet — run one and it stays here.</div>}
          {scans.map((s, i) => (
            <div key={s.id} className="row" style={{ gap: 14, padding: "15px 18px", borderBottom: i < scans.length - 1 ? "1px solid var(--line)" : "none" }}>
              <button onClick={() => nav(`/scan/${s.id}`)} className="row grow" style={{ gap: 14, minWidth: 0, background: "transparent", border: "none", color: "inherit", cursor: "pointer", textAlign: "left" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", flex: "0 0 8px", background: DOT[s.status] ?? "var(--faint)" }} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>{s.input}</div>
                  <div className="faint" style={{ fontSize: 12 }}>{s.module} · {s.count} assets</div>
                </div>
              </button>
              <span style={{ fontSize: 12, fontWeight: 600, color: DOT[s.status] ?? "var(--faint)", width: 64, textAlign: "right" }}>{s.status}</span>
              <span className="faint" style={{ fontSize: 12, width: 120, textAlign: "right" }}>{new Date(s.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
              <button className="btn ghost" style={{ height: 32, padding: "0 10px", color: armed === s.id ? "var(--crit)" : "var(--faint)" }} onClick={() => del(s.id)} title="Delete scan">{armed === s.id ? "Confirm?" : "🗑"}</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
