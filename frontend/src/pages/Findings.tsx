import { useState } from "react";
import { TopBar } from "../ui/Shell";
import { IconReport } from "../ui/icons";
import { SAMPLE_FINDINGS, SEV_COLOR, type SampleFinding, type Sev } from "../lib/sample";

const ORDER: Sev[] = ["critical", "high", "medium", "low", "info"];

export function Findings() {
  const [sel, setSel] = useState<SampleFinding>(SAMPLE_FINDINGS[0]);
  const groups = ORDER.map((s) => ({ sev: s, items: SAMPLE_FINDINGS.filter((f) => f.severity === s) })).filter((g) => g.items.length);

  return (
    <>
      <TopBar title="Findings" sub={`${SAMPLE_FINDINGS.length} shown · sample data until nuclei is wired`} />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.25fr 1fr", overflow: "hidden" }}>
        {/* list */}
        <div style={{ overflow: "auto", borderRight: "1px solid var(--line)" }}>
          {groups.map((g) => (
            <div key={g.sev}>
              <div style={{ padding: "16px 24px 8px", fontSize: 11, fontWeight: 700, letterSpacing: .6, color: "var(--faint)" }}>{g.sev.toUpperCase()} · {g.items.length}</div>
              {g.items.map((f) => (
                <button key={f.id} onClick={() => setSel(f)} style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 24px", width: "100%", textAlign: "left", background: sel.id === f.id ? "rgba(47,212,189,.05)" : "transparent", border: "none", borderLeft: `2px solid ${sel.id === f.id ? "var(--brand)" : "transparent"}`, color: "inherit", cursor: "pointer" }}>
                  <span style={{ width: 4, height: 36, borderRadius: 3, background: SEV_COLOR[f.severity] }} />
                  <div className="grow"><div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.title}</div><div className="mono faint" style={{ fontSize: 12 }}>{f.host}</div></div>
                  <div style={{ textAlign: "right" }}><div style={{ fontSize: 11, fontWeight: 700, color: SEV_COLOR[f.severity] }}>{f.cvss}</div><div className="faint" style={{ fontSize: 10.5 }}>CVSS</div></div>
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* detail */}
        <div style={{ overflow: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="row" style={{ gap: 10 }}><span className={`sev ${sel.severity}`}>{sel.severity.toUpperCase()}</span><span className="mono faint" style={{ fontSize: 11.5 }}>{sel.source}</span></div>
          <div><div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.4px", lineHeight: 1.3 }}>{sel.title}</div><div className="mono muted" style={{ fontSize: 13, marginTop: 6 }}>{sel.host}</div></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
            <Metric k="CVSS" v={sel.cvss} color={SEV_COLOR[sel.severity]} />
            <Metric k="EPSS" v={`${sel.epss}%`} />
            <Metric k="CWE" v={sel.cwe.replace("CWE-", "")} />
            <div className="card" style={{ padding: "12px 14px", background: sel.kev ? "rgba(255,93,108,.08)" : undefined, borderColor: sel.kev ? "rgba(255,93,108,.25)" : undefined }}><div className="faint" style={{ fontSize: 10.5 }}>KEV</div><div style={{ fontSize: 13, fontWeight: 700, paddingTop: 4, color: sel.kev ? "var(--crit)" : "var(--faint)" }}>{sel.kev ? "Listed" : "—"}</div></div>
          </div>
          <div><div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 8 }}>DESCRIPTION</div><p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: "#c3cbd4" }}>{sel.description}</p></div>
          {sel.cve && <div><div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 8 }}>REFERENCE</div><span className="mono" style={{ fontSize: 13, color: "var(--brand)" }}>{sel.cve}</span></div>}
          <button className="btn primary" style={{ height: 42 }}><IconReport size={16} /> Add to report</button>
        </div>
      </div>
    </>
  );
}

function Metric({ k, v, color }: { k: string; v: string | number; color?: string }) {
  return <div className="card" style={{ padding: "12px 14px" }}><div className="faint" style={{ fontSize: 10.5 }}>{k}</div><div style={{ fontSize: 18, fontWeight: 800, color: color ?? "var(--text)" }}>{v}</div></div>;
}
