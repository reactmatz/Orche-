import { useEffect, useMemo, useState } from "react";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { api, type Finding } from "../lib/api";
import { useTargets } from "../lib/targets";
import { SAMPLE_FINDINGS, SEV_COLOR, type Sev } from "../lib/sample";

const ORDER: Sev[] = ["critical", "high", "medium", "low", "info"];

interface Item {
  key: string; title: string; host: string; severity: Sev; source: string;
  cwe?: string | null; cve?: string | null; matchedAt?: string | null;
  cvss?: number; epss?: number; kev?: boolean; description?: string;
}

export function Findings() {
  const { active } = useTargets();
  const [real, setReal] = useState<Finding[] | null>(null);

  useEffect(() => {
    if (!active) return;
    setReal(null);
    api.targetFindings(active.id).then(setReal).catch(() => setReal([]));
  }, [active?.id]);

  const { items, isSample } = useMemo(() => {
    if (real && real.length > 0) {
      return {
        isSample: false,
        items: real.map((f, i): Item => ({
          key: f.id ?? String(i), title: f.title, host: f.host, severity: (f.severity as Sev) ?? "info",
          source: f.templateId, cwe: f.cwe, cve: f.cve, matchedAt: f.matchedAt,
        })),
      };
    }
    return {
      isSample: true,
      items: SAMPLE_FINDINGS.map((f): Item => ({
        key: f.id, title: f.title, host: f.host, severity: f.severity, source: f.source,
        cwe: f.cwe, cve: f.cve, cvss: f.cvss, epss: f.epss, kev: f.kev, description: f.description,
      })),
    };
  }, [real]);

  const [selKey, setSelKey] = useState<string | null>(null);
  const sel = items.find((i) => i.key === selKey) ?? items[0];

  if (!active) return <EmptyTarget title="Findings" />;

  const groups = ORDER.map((s) => ({ sev: s, items: items.filter((f) => f.severity === s) })).filter((g) => g.items.length);

  return (
    <>
      <TopBar title="Findings" sub={isSample ? `${active.name} · no nuclei findings yet — showing a sample` : `${active.name} · ${items.length} from nuclei`} />
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.25fr 1fr", overflow: "hidden" }}>
        <div style={{ overflow: "auto", borderRight: "1px solid var(--line)" }}>
          {groups.map((g) => (
            <div key={g.sev}>
              <div style={{ padding: "16px 24px 8px", fontSize: 11, fontWeight: 700, letterSpacing: .6, color: "var(--faint)" }}>{g.sev.toUpperCase()} · {g.items.length}</div>
              {g.items.map((f) => (
                <button key={f.key} onClick={() => setSelKey(f.key)} style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 24px", width: "100%", textAlign: "left", background: sel?.key === f.key ? "rgba(47,212,189,.05)" : "transparent", border: "none", borderLeft: `2px solid ${sel?.key === f.key ? "var(--brand)" : "transparent"}`, color: "inherit", cursor: "pointer" }}>
                  <span style={{ width: 4, height: 36, borderRadius: 3, background: SEV_COLOR[f.severity] }} />
                  <div className="grow" style={{ minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.title}</div><div className="mono faint" style={{ fontSize: 12 }}>{f.host}</div></div>
                  {f.cvss != null && <div style={{ textAlign: "right" }}><div style={{ fontSize: 11, fontWeight: 700, color: SEV_COLOR[f.severity] }}>{f.cvss}</div><div className="faint" style={{ fontSize: 10.5 }}>CVSS</div></div>}
                </button>
              ))}
            </div>
          ))}
        </div>

        {sel && (
          <div style={{ overflow: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="row" style={{ gap: 10 }}><span className={`sev ${sel.severity}`}>{sel.severity.toUpperCase()}</span><span className="mono faint" style={{ fontSize: 11.5 }}>{sel.source}</span></div>
            <div><div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.4px", lineHeight: 1.3 }}>{sel.title}</div><div className="mono muted" style={{ fontSize: 13, marginTop: 6, wordBreak: "break-all" }}>{sel.matchedAt ?? sel.host}</div></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
              <Metric k="CVSS" v={sel.cvss ?? "—"} color={sel.cvss != null ? SEV_COLOR[sel.severity] : undefined} />
              <Metric k="EPSS" v={sel.epss != null ? `${sel.epss}%` : "—"} />
              <Metric k="CWE" v={sel.cwe ? sel.cwe.replace("CWE-", "") : "—"} />
              <Metric k="CVE" v={sel.cve ?? "—"} />
            </div>
            {sel.description && <div><div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 8 }}>DESCRIPTION</div><p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: "#c3cbd4" }}>{sel.description}</p></div>}
          </div>
        )}
      </div>
    </>
  );
}

function Metric({ k, v, color }: { k: string; v: string | number; color?: string }) {
  return <div className="card" style={{ padding: "12px 14px" }}><div className="faint" style={{ fontSize: 10.5 }}>{k}</div><div style={{ fontSize: 16, fontWeight: 800, color: color ?? "var(--text)", wordBreak: "break-all" }}>{v}</div></div>;
}
