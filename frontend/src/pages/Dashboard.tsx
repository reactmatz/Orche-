import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconPlus } from "../ui/icons";
import { api, type ScanSummary } from "../lib/api";
import { useTargets } from "../lib/targets";
import { SAMPLE_FINDINGS, SEV_COUNT, SEV_COLOR, type Sev } from "../lib/sample";

export function Dashboard() {
  const { active } = useTargets();
  const [scans, setScans] = useState<ScanSummary[]>([]);

  useEffect(() => {
    if (!active) return;
    setScans([]);
    api.targetScans(active.id).then(setScans).catch(() => setScans([]));
  }, [active?.id]);

  if (!active) return <EmptyTarget title="Dashboard" />;

  const openFindings = Object.values(SEV_COUNT).reduce((a, b) => a + b, 0);

  return (
    <>
      <TopBar title="Dashboard" sub={`${active.name} · overview of your attack surface`}>
        <Link to="/scan/new" className="btn primary"><IconPlus size={16} /> New scan</Link>
      </TopBar>
      <div className="body" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 16 }}>
          <div className="card" style={{ background: "linear-gradient(150deg,#19303a,#141925)", borderColor: "rgba(47,212,189,.22)", padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="row" style={{ justifyContent: "space-between" }}><span style={{ fontSize: 12, color: "#9fb0b2", fontWeight: 600 }}>Attack-surface score</span><span className="sev" style={{ color: "var(--med)", background: "rgba(245,196,81,.14)" }}>Moderate</span></div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}><span style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-1.5px", lineHeight: 1 }}>62</span><span className="faint" style={{ fontSize: 13, paddingBottom: 9 }}>/ 100</span></div>
            <div style={{ height: 7, borderRadius: 5, background: "rgba(217,223,228,.1)", overflow: "hidden" }}><div style={{ width: "62%", height: "100%", background: "linear-gradient(90deg,#2fd4bd,#f5c451)" }} /></div>
          </div>
          <Tile label="Scans" value={active.scans} foot="in this target" />
          <Tile label="Assets discovered" value={active.assets} foot="live from your scans" footColor="var(--brand)" />
          <Tile label="Open findings" value={openFindings} foot="sample · nuclei pending" footColor="var(--high)" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16 }}>
          <div className="card" style={{ overflow: "hidden" }}>
            <div className="row" style={{ justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--line)" }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Latest findings</span>
              <Link to="/findings" style={{ fontSize: 12, color: "var(--brand)", fontWeight: 600 }}>View all</Link>
            </div>
            {SAMPLE_FINDINGS.slice(0, 4).map((f, i) => (
              <div key={f.id} className="row" style={{ gap: 13, padding: "13px 20px", borderBottom: i < 3 ? "1px solid var(--line)" : "none" }}>
                <span className={`sev ${f.severity}`} style={{ flex: "0 0 66px" }}>{f.severity.toUpperCase()}</span>
                <div className="grow"><div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.title}</div><div className="mono faint" style={{ fontSize: 12 }}>{f.host}</div></div>
                <span className="faint" style={{ fontSize: 11 }}>{f.cwe}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card" style={{ padding: "18px 20px" }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Findings by severity</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                {(Object.keys(SEV_COUNT) as Sev[]).map((s) => (
                  <div key={s} className="row" style={{ gap: 10 }}>
                    <span className="muted" style={{ flex: "0 0 58px", fontSize: 11.5, textTransform: "capitalize" }}>{s}</span>
                    <div className="grow" style={{ height: 8, borderRadius: 5, background: "rgba(217,223,228,.07)" }}>
                      <div style={{ width: `${Math.min(100, SEV_COUNT[s] * 16)}%`, height: "100%", borderRadius: 5, background: SEV_COLOR[s] }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, width: 18, textAlign: "right" }}>{SEV_COUNT[s]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card grow" style={{ padding: "18px 20px" }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Recent scans</div>
              {scans.length === 0 && <div className="faint" style={{ fontSize: 13 }}>No scans yet. Start one from New scan.</div>}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {scans.slice(0, 5).map((s) => (
                  <Link key={s.id} to={`/scan/${s.id}`} className="row" style={{ gap: 11 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", flex: "0 0 8px", background: s.status === "Done" ? "var(--brand)" : s.status === "Failed" ? "var(--crit)" : "var(--med)" }} />
                    <div className="grow"><div style={{ fontSize: 13, fontWeight: 600 }}>{s.input}</div><div className="faint" style={{ fontSize: 11 }}>{s.module} · {s.count} assets</div></div>
                    <span className="faint" style={{ fontSize: 11 }}>{new Date(s.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Tile({ label, value, foot, footColor }: { label: string; value: number | string; foot: string; footColor?: string }) {
  return (
    <div className="card" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
      <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-1px" }}>{value}</span>
      <span style={{ fontSize: 12, color: footColor ?? "var(--faint)" }}>{foot}</span>
    </div>
  );
}
