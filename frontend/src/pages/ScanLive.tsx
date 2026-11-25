import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { IconCheck, IconSpinner, IconStop } from "../ui/icons";
import { useLiveScan, type StageState } from "../lib/useLiveScan";
import { api } from "../lib/api";

const TOOL_COLOR: Record<string, string> = {
  subfinder: "var(--brand)", httpx: "var(--low)", naabu: "var(--med)", nuclei: "var(--high)",
};

export function ScanLive() {
  const { id } = useParams();
  const { phase, detail, assets, findings, logs, stages, error, stageOrder } = useLiveScan(id);
  const [stopping, setStopping] = useState(false);
  const target = detail?.input ?? "scan";
  const running = phase === "running" || phase === "loading";

  const chip = {
    loading: { t: "Loading", c: "var(--med)" }, running: { t: "Running", c: "var(--med)" },
    done: { t: "Done", c: "var(--brand)" }, failed: { t: "Failed", c: "var(--crit)" }, stopped: { t: "Stopped", c: "var(--faint)" },
  }[phase];

  async function stop() {
    if (!id) return;
    setStopping(true);
    try { await api.stopScan(id); } catch { /* ignore */ }
  }

  return (
    <>
      <TopBar title={target} sub={detail ? `pipeline · started ${new Date(detail.createdAt).toLocaleTimeString()}` : "Live scan"}>
        <span className="row" style={{ gap: 6, fontSize: 11.5, color: chip.c, background: "var(--card)", border: "1px solid var(--line-2)", padding: "6px 10px", borderRadius: 20, fontWeight: 600 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: chip.c }} />{chip.t}
        </span>
        {!running && <Link to="/scan/new" className="btn ghost">New scan</Link>}
        {running && <button className="btn danger" disabled={stopping} onClick={stop}><IconStop /> {stopping ? "Stopping…" : "Stop"}</button>}
      </TopBar>

      <div className="body" style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: 20, overflow: "hidden", height: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, overflow: "auto" }}>
          <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3 }}>PIPELINE</div>
          {stageOrder.map((name) => <Stage key={name} name={name} s={stages[name]} />)}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 4 }}>
            <div className="card" style={{ padding: 16 }}><div className="muted" style={{ fontSize: 11.5 }}>Assets</div><div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.5px" }}>{assets.length}</div></div>
            <div className="card" style={{ padding: 16 }}><div className="muted" style={{ fontSize: 11.5 }}>Findings</div><div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.5px", color: findings.length ? "var(--high)" : "var(--text)" }}>{findings.length}</div></div>
          </div>
          {error && <div className="toast err">{error}</div>}
        </div>

        <div style={{ background: "var(--term)", border: "1px solid var(--line-2)", borderRadius: 13, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div className="row" style={{ gap: 8, padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--crit)" }} />
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--med)" }} />
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--brand)" }} />
            <span className="mono faint" style={{ marginLeft: 8, fontSize: 12 }}>live output</span>
          </div>
          <div className="mono" style={{ flex: 1, overflow: "auto", padding: 16, fontSize: 12.5, lineHeight: 1.85 }}>
            {logs.length === 0 && <div className="faint">Waiting for output…</div>}
            {logs.map((l, i) => (
              <div key={i} className="faint"><span style={{ color: TOOL_COLOR[l.tool] ?? "var(--muted)" }}>[{l.tool}]</span> <span style={{ color: "var(--text)" }}>{l.line}</span></div>
            ))}
            {running && <div className="row" style={{ gap: 7 }}><span style={{ width: 8, height: 15, background: "var(--brand)", display: "inline-block", borderRadius: 1 }} /></div>}
            {phase === "done" && <div style={{ color: "var(--brand)", marginTop: 6 }}>done · {assets.length} assets · {findings.length} findings</div>}
          </div>
        </div>
      </div>
    </>
  );
}

function Stage({ name, s }: { name: string; s?: StageState }) {
  const status = s?.status ?? "queued";
  const color = status === "done" ? "var(--brand)" : status === "running" ? "var(--med)" : status === "failed" ? "var(--crit)" : "var(--faint)";
  const border = status === "running" ? "rgba(245,196,81,.35)" : status === "failed" ? "rgba(255,93,108,.3)" : "var(--line)";
  const icon = status === "done" ? <IconCheck size={15} /> : status === "running" ? <IconSpinner size={15} /> : <span className="mono" style={{ fontSize: 11 }}>··</span>;
  const right = status === "done" && s?.count != null ? `${s.count}`
    : status === "running" ? "running"
    : status === "skipped" ? "skipped"
    : status === "failed" ? "failed"
    : "queued";
  return (
    <div className="card" style={{ borderColor: border, padding: "16px 18px", opacity: status === "queued" || status === "skipped" ? .6 : 1 }}>
      <div className="row" style={{ gap: 11 }}>
        <span style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>{icon}</span>
        <div className="grow" style={{ fontSize: 13.5, fontWeight: 600 }}>{name}</div>
        <span style={{ fontSize: 12, color, fontWeight: 600 }} title={s?.note ?? ""}>{right}</span>
      </div>
    </div>
  );
}
