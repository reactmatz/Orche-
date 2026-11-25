import { useEffect, useMemo, useState } from "react";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconDownload } from "../ui/icons";
import { api, type Finding } from "../lib/api";
import { useTargets } from "../lib/targets";
import { SAMPLE_FINDINGS } from "../lib/sample";

/** Report built from a real finding (prefers starred) using the note written during triage. */
export function Reports() {
  const { active } = useTargets();
  const [real, setReal] = useState<Finding[] | null>(null);
  const [selId, setSelId] = useState<string | null>(null);

  useEffect(() => { if (active) { setReal(null); api.targetFindings(active.id).then(setReal).catch(() => setReal([])); } }, [active?.id]);

  const isSample = !real || real.length === 0;
  const candidates: Finding[] = useMemo(() => {
    if (!isSample) {
      const starred = real!.filter((f) => f.starred);
      return (starred.length ? starred : real!);
    }
    const f = SAMPLE_FINDINGS[0];
    return [{ host: f.host, title: f.title, severity: f.severity, templateId: f.source, cwe: f.cwe, cve: f.cve, note: f.description }];
  }, [real, isSample]);

  const f = candidates.find((x) => x.id === selId) ?? candidates[0];

  if (!active) return <EmptyTarget title="Report" />;

  function copy() {
    if (f) navigator.clipboard?.writeText(markdown(f, active!.name)).catch(() => {});
  }
  function exportMd() {
    if (!f) return;
    const blob = new Blob([markdown(f, active!.name)], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${f.title.replace(/\s+/g, "-").slice(0, 40)}.md`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <TopBar title="Report" sub={isSample ? "sample · star findings to build real reports" : `${active.name} · ${candidates.length} ${real!.some((x) => x.starred) ? "starred" : "findings"}`}>
        {candidates.length > 1 && (
          <select value={f?.id ?? ""} onChange={(e) => setSelId(e.target.value)} style={{ height: 38, background: "var(--card)", border: "1px solid var(--line-2)", borderRadius: 9, color: "var(--text)", fontSize: 13, padding: "0 10px", maxWidth: 260 }}>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        )}
        <button className="btn ghost" onClick={copy}>Copy</button>
        <button className="btn primary" onClick={exportMd} disabled={isSample}><IconDownload size={15} /> Export .md</button>
      </TopBar>
      <div className="body" style={{ display: "flex", justifyContent: "center" }}>
        {f && (
          <div className="card" style={{ width: "100%", maxWidth: 760, padding: "40px 44px" }}>
            <div className="row" style={{ gap: 10, marginBottom: 18 }}>
              <span className={`sev ${f.severity}`}>{f.severity.toUpperCase()}</span>
              <span className="mono faint" style={{ fontSize: 11.5 }}>{f.cwe ?? f.templateId}{f.cve ? ` · ${f.cve}` : ""}</span>
            </div>
            <h1 style={{ margin: "0 0 6px", fontSize: 25, fontWeight: 800, letterSpacing: "-.6px", lineHeight: 1.25 }}>{f.title}</h1>
            <div className="faint" style={{ fontSize: 13, marginBottom: 26, paddingBottom: 22, borderBottom: "1px solid var(--line)" }}>{active.name} · reported by reactmatz · {new Date().toLocaleDateString()}</div>

            <Section title="AFFECTED ASSET"><p style={p}><code style={c}>{f.matchedAt ?? f.host}</code></p></Section>
            <Section title="DETAILS">
              {f.note ? <p style={{ ...p, whiteSpace: "pre-wrap" }}>{f.note}</p>
                : <p style={{ ...p, color: "var(--faint)" }}>No note yet — add repro steps and impact on the finding in the Findings tab, and they appear here.</p>}
            </Section>
            {(f.cwe || f.cve) && <Section title="CLASSIFICATION"><p style={p}>{[f.cwe, f.cve].filter(Boolean).join(" · ")}</p></Section>}
          </div>
        )}
      </div>
    </>
  );
}

const p: React.CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.7, color: "#c3cbd4" };
const c: React.CSSProperties = { fontFamily: "'JetBrains Mono', monospace", color: "var(--text)" };
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div style={{ marginBottom: 24 }}><h2 style={{ fontSize: 13, fontWeight: 700, color: "var(--brand)", letterSpacing: .4, margin: "0 0 10px" }}>{title}</h2>{children}</div>;
}
function markdown(f: Finding, target: string): string {
  return `# [${f.severity.toUpperCase()}] ${f.title}\n\n`
    + `**Target:** ${target}\n**Affected:** ${f.matchedAt ?? f.host}\n`
    + `${f.cwe ? `**CWE:** ${f.cwe}\n` : ""}${f.cve ? `**CVE:** ${f.cve}\n` : ""}`
    + `**Template:** ${f.templateId}\n\n## Details\n\n${f.note || "_add repro steps and impact_"}\n`;
}
