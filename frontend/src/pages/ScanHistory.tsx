import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconPlus } from "../ui/icons";
import { api, type ScanSummary } from "../lib/api";
import { useTargets } from "../lib/targets";

const DOT: Record<string, string> = { Done: "var(--brand)", Failed: "var(--crit)", Running: "var(--med)", Queued: "var(--faint)" };

/** Scan history for the active target — every scan stays here to reopen whenever you want. */
export function ScanHistory() {
  const { active } = useTargets();
  const nav = useNavigate();
  const [scans, setScans] = useState<ScanSummary[]>([]);

  useEffect(() => {
    if (!active) return;
    setScans([]);
    api.targetScans(active.id).then(setScans).catch(() => setScans([]));
  }, [active?.id]);

  if (!active) return <EmptyTarget title="Scans" />;

  return (
    <>
      <TopBar title="Scans" sub={`${active.name} · ${scans.length} saved`}>
        <Link to="/scan/new" className="btn primary"><IconPlus size={16} /> New scan</Link>
      </TopBar>
      <div className="body">
        <div className="card" style={{ overflow: "hidden" }}>
          {scans.length === 0 && <div className="faint" style={{ padding: "22px 18px", fontSize: 13 }}>No scans yet — run one and it stays here.</div>}
          {scans.map((s, i) => (
            <button key={s.id} onClick={() => nav(`/scan/${s.id}`)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", textAlign: "left", padding: "15px 18px", background: "transparent", border: "none", borderBottom: i < scans.length - 1 ? "1px solid var(--line)" : "none", color: "inherit", cursor: "pointer" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", flex: "0 0 8px", background: DOT[s.status] ?? "var(--faint)" }} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>{s.input}</div>
                <div className="faint" style={{ fontSize: 12 }}>{s.module} · {s.count} assets</div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, color: DOT[s.status] ?? "var(--faint)", width: 70, textAlign: "right" }}>{s.status}</span>
              <span className="faint" style={{ fontSize: 12, width: 130, textAlign: "right" }}>{new Date(s.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
