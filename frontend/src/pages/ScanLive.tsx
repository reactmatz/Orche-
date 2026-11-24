import { useParams, Link } from "react-router-dom";
import { TopBar } from "../ui/Shell";
import { IconCheck, IconSpinner, IconStop } from "../ui/icons";
import { useLiveScan } from "../lib/useLiveScan";

export function ScanLive() {
  const { id } = useParams();
  const { phase, detail, assets, error } = useLiveScan(id);
  const target = detail?.target ?? "scan";
  const running = phase === "running" || phase === "loading";

  const statusChip = {
    loading: { t: "Loading", c: "var(--med)" },
    running: { t: "Running", c: "var(--med)" },
    done: { t: "Done", c: "var(--brand)" },
    failed: { t: "Failed", c: "var(--crit)" },
  }[phase];

  return (
    <>
      <TopBar title={target} sub={detail ? `${detail.module} · started ${new Date(detail.createdAt).toLocaleTimeString()}` : "Live scan"}>
        <span className="row" style={{ gap: 6, fontSize: 11.5, color: statusChip.c, background: "var(--card)", border: "1px solid var(--line-2)", padding: "6px 10px", borderRadius: 20, fontWeight: 600 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: statusChip.c }} />{statusChip.t}
        </span>
        {!running && <Link to="/scan" className="btn ghost">New scan</Link>}
        {running && <button className="btn danger"><IconStop /> Stop</button>}
      </TopBar>

      <div className="body" style={{ display: "grid", gridTemplateColumns: "1fr 1.25fr", gap: 20, overflow: "hidden", height: "100%" }}>
        {/* stages */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, overflow: "auto" }}>
          <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3 }}>PIPELINE</div>
          <Stage name="subfinder" state={phase === "done" ? "done" : phase === "failed" ? "failed" : "running"} note={`${assets.length} found`} />
          <Stage name="httpx" state="queued" />
          <Stage name="naabu" state="queued" />
          <Stage name="nuclei" state="queued" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 4 }}>
            <div className="card" style={{ padding: 16 }}><div className="muted" style={{ fontSize: 11.5 }}>Assets</div><div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.5px" }}>{assets.length}</div></div>
            <div className="card" style={{ padding: 16 }}><div className="muted" style={{ fontSize: 11.5 }}>Status</div><div style={{ fontSize: 15, fontWeight: 700, paddingTop: 6, color: statusChip.c }}>{statusChip.t}</div></div>
          </div>
          {error && <div className="toast err">{error}</div>}
        </div>

        {/* console */}
        <div style={{ background: "var(--term)", border: "1px solid var(--line-2)", borderRadius: 13, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div className="row" style={{ gap: 8, padding: "12px 16px", borderBottom: "1px solid var(--line)" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--crit)" }} />
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--med)" }} />
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--brand)" }} />
            <span className="mono faint" style={{ marginLeft: 8, fontSize: 12 }}>live output</span>
          </div>
          <div className="mono" style={{ flex: 1, overflow: "auto", padding: 16, fontSize: 12.5, lineHeight: 1.9 }}>
            {assets.length === 0 && <div className="faint">Waiting for results…</div>}
            {assets.map((a) => (
              <div key={a.value} className="faint"><span style={{ color: "var(--brand)" }}>[subfinder]</span> <span style={{ color: "var(--text)" }}>{a.value}</span></div>
            ))}
            {running && <div className="row" style={{ gap: 7 }}><span style={{ color: "var(--brand)" }}>[subfinder]</span><span style={{ width: 8, height: 15, background: "var(--brand)", display: "inline-block", borderRadius: 1 }} /></div>}
            {phase === "done" && <div style={{ color: "var(--brand)", marginTop: 6 }}>done · {assets.length} subdomains</div>}
          </div>
        </div>
      </div>
    </>
  );
}

function Stage({ name, state, note }: { name: string; state: "done" | "running" | "failed" | "queued"; note?: string }) {
  const border = state === "running" ? "rgba(245,196,81,.35)" : "var(--line)";
  const icon = state === "done" ? <IconCheck size={15} /> : state === "running" ? <IconSpinner size={15} /> : <span className="mono" style={{ fontSize: 11 }}>··</span>;
  const color = state === "done" ? "var(--brand)" : state === "running" ? "var(--med)" : "var(--faint)";
  return (
    <div className="card" style={{ borderColor: border, padding: "16px 18px", opacity: state === "queued" ? .55 : 1 }}>
      <div className="row" style={{ gap: 11 }}>
        <span style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}>{icon}</span>
        <div className="grow" style={{ fontSize: 13.5, fontWeight: 600 }}>{name}</div>
        {note && <span style={{ fontSize: 12, color, fontWeight: 600 }}>{note}</span>}
        {state === "queued" && <span className="faint" style={{ fontSize: 12 }}>queued</span>}
      </div>
    </div>
  );
}
