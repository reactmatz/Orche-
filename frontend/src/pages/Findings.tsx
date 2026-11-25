import { useEffect, useMemo, useState } from "react";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconDownload } from "../ui/icons";
import { api, type Finding } from "../lib/api";
import { useTargets } from "../lib/targets";
import { SAMPLE_FINDINGS, SEV_COLOR, type Sev } from "../lib/sample";

const SEV_ORDER: Sev[] = ["critical", "high", "medium", "low", "info"];
const STATES = ["open", "confirmed", "reported", "duplicate", "false_positive"] as const;
const STATE_LABEL: Record<string, string> = { open: "Open", confirmed: "Confirmed", reported: "Reported", duplicate: "Duplicate", false_positive: "False positive" };
const STATE_COLOR: Record<string, string> = { open: "var(--muted)", confirmed: "var(--high)", reported: "var(--brand)", duplicate: "var(--faint)", false_positive: "var(--faint)" };

export function Findings() {
  const { active } = useTargets();
  const [real, setReal] = useState<Finding[] | null>(null);
  const [sevF, setSevF] = useState<Sev | "all">("all");
  const [stateF, setStateF] = useState<string>("all");
  const [selId, setSelId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState("");

  function reload() { if (active) api.targetFindings(active.id).then(setReal).catch(() => setReal([])); }
  useEffect(() => { setReal(null); reload(); }, [active?.id]);

  const isSample = !real || real.length === 0;
  const list: Finding[] = useMemo(() => (isSample
    ? SAMPLE_FINDINGS.map((f) => ({ id: undefined, host: f.host, title: f.title, severity: f.severity, templateId: f.source, cwe: f.cwe, cve: f.cve, state: "open", starred: false, note: "" }))
    : real!), [real, isSample]);

  const shown = list.filter((f) => (sevF === "all" || f.severity === sevF) && (stateF === "all" || (f.state ?? "open") === stateF));
  const sel = list.find((f) => f.id === selId) ?? shown[0] ?? list[0];

  useEffect(() => { setDraftNote(sel?.note ?? ""); }, [sel?.id]);

  if (!active) return <EmptyTarget title="Findings" />;

  async function patch(f: Finding, p: { state?: string; note?: string; starred?: boolean }) {
    if (!f.id) return;
    await api.updateFinding(f.id, p).catch(() => {});
    setReal((prev) => prev?.map((x) => (x.id === f.id ? { ...x, ...p } : x)) ?? prev);
  }
  async function del(f: Finding) {
    if (!f.id || !confirm("Delete this finding?")) return;
    await api.deleteFinding(f.id).catch(() => {});
    setReal((prev) => prev?.filter((x) => x.id !== f.id) ?? prev);
  }

  function exportFile(kind: "md" | "csv") {
    const rows = shown;
    let text: string;
    if (kind === "csv") {
      text = ["severity,title,host,cwe,cve,state,matched_at", ...rows.map((f) =>
        [f.severity, f.title, f.host, f.cwe ?? "", f.cve ?? "", f.state ?? "open", f.matchedAt ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
    } else {
      text = `# ${active!.name} — findings\n\n` + rows.map((f) =>
        `## [${f.severity.toUpperCase()}] ${f.title}\n\n- Host: \`${f.host}\`\n- Template: ${f.templateId}\n${f.cwe ? `- ${f.cwe}\n` : ""}${f.cve ? `- ${f.cve}\n` : ""}${f.matchedAt ? `- Matched: ${f.matchedAt}\n` : ""}- State: ${STATE_LABEL[f.state ?? "open"]}\n${f.note ? `\n${f.note}\n` : ""}`).join("\n");
    }
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${active!.name.replace(/\s+/g, "-")}-findings.${kind}`; a.click();
    URL.revokeObjectURL(url);
  }

  const groups = SEV_ORDER.map((s) => ({ sev: s, items: shown.filter((f) => f.severity === s) })).filter((g) => g.items.length);

  return (
    <>
      <TopBar title="Findings" sub={isSample ? `${active.name} · no nuclei findings yet — showing a sample` : `${active.name} · ${list.length} from nuclei`}>
        {!isSample && <><button className="btn ghost" onClick={() => exportFile("md")}><IconDownload size={14} /> .md</button>
          <button className="btn ghost" onClick={() => exportFile("csv")}><IconDownload size={14} /> .csv</button></>}
      </TopBar>

      {!isSample && (
        <div className="row" style={{ gap: 8, padding: "12px 24px", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
          <Pill on={sevF === "all"} onClick={() => setSevF("all")}>All severities</Pill>
          {SEV_ORDER.map((s) => <Pill key={s} on={sevF === s} color={SEV_COLOR[s]} onClick={() => setSevF(s)}>{s}</Pill>)}
          <span style={{ width: 1, height: 20, background: "var(--line-2)", margin: "0 4px" }} />
          <Pill on={stateF === "all"} onClick={() => setStateF("all")}>Any state</Pill>
          {STATES.map((s) => <Pill key={s} on={stateF === s} onClick={() => setStateF(s)}>{STATE_LABEL[s]}</Pill>)}
        </div>
      )}

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1.25fr 1fr", overflow: "hidden" }}>
        <div style={{ overflow: "auto", borderRight: "1px solid var(--line)" }}>
          {groups.length === 0 && <div className="faint" style={{ padding: 24, fontSize: 13 }}>No findings match these filters.</div>}
          {groups.map((g) => (
            <div key={g.sev}>
              <div style={{ padding: "16px 24px 8px", fontSize: 11, fontWeight: 700, letterSpacing: .6, color: "var(--faint)" }}>{g.sev.toUpperCase()} · {g.items.length}</div>
              {g.items.map((f, idx) => (
                <button key={f.id ?? idx} onClick={() => setSelId(f.id ?? null)} style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 24px", width: "100%", textAlign: "left", background: sel?.id === f.id && f.id ? "rgba(47,212,189,.05)" : "transparent", border: "none", borderLeft: `2px solid ${sel?.id === f.id && f.id ? "var(--brand)" : "transparent"}`, color: "inherit", cursor: "pointer" }}>
                  <span style={{ width: 4, height: 36, borderRadius: 3, background: SEV_COLOR[f.severity as Sev] }} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row" style={{ gap: 7 }}>{f.starred && <span style={{ color: "var(--med)" }}>★</span>}<span style={{ fontSize: 13.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.title}</span></div>
                    <div className="mono faint" style={{ fontSize: 12 }}>{f.host}</div>
                  </div>
                  {!isSample && <span style={{ fontSize: 10.5, fontWeight: 600, color: STATE_COLOR[f.state ?? "open"] }}>{STATE_LABEL[f.state ?? "open"]}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>

        {sel && (
          <div style={{ overflow: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="row" style={{ gap: 10 }}>
              <span className={`sev ${sel.severity}`}>{sel.severity.toUpperCase()}</span>
              <span className="mono faint grow" style={{ fontSize: 11.5 }}>{sel.templateId}</span>
              {!isSample && sel.id && <button onClick={() => patch(sel, { starred: !sel.starred })} title="Star" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: sel.starred ? "var(--med)" : "var(--faint)" }}>{sel.starred ? "★" : "☆"}</button>}
            </div>
            <div><div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-.4px", lineHeight: 1.3 }}>{sel.title}</div><div className="mono muted" style={{ fontSize: 13, marginTop: 6, wordBreak: "break-all" }}>{sel.matchedAt ?? sel.host}</div></div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <Metric k="CWE" v={sel.cwe ? sel.cwe.replace("CWE-", "") : "—"} />
              <Metric k="CVE" v={sel.cve ?? "—"} />
              <Metric k="HOST" v={sel.host} />
            </div>

            {!isSample && sel.id && (
              <>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 8 }}>TRIAGE</div>
                  <div className="row" style={{ gap: 7, flexWrap: "wrap" }}>
                    {STATES.map((s) => (
                      <button key={s} onClick={() => patch(sel, { state: s })} style={{ padding: "7px 12px", borderRadius: 8, fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: (sel.state ?? "open") === s ? "rgba(47,212,189,.12)" : "var(--card)", border: `1px solid ${(sel.state ?? "open") === s ? "rgba(47,212,189,.4)" : "var(--line-2)"}`, color: (sel.state ?? "open") === s ? "var(--brand)" : "var(--muted)" }}>{STATE_LABEL[s]}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: .3, marginBottom: 8 }}>NOTE</div>
                  <textarea value={draftNote} onChange={(e) => setDraftNote(e.target.value)} onBlur={() => draftNote !== (sel.note ?? "") && patch(sel, { note: draftNote })} placeholder="Repro steps, impact, references…" style={{ width: "100%", minHeight: 90, padding: 12, background: "var(--bg)", border: "1px solid var(--line-2)", borderRadius: 10, color: "var(--text)", fontSize: 13, fontFamily: "inherit", resize: "vertical", outline: "none" }} />
                </div>
                <div className="row" style={{ gap: 10 }}>
                  <button className="btn ghost" style={{ color: "var(--crit)" }} onClick={() => del(sel)}>Delete finding</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function Pill({ on, color, onClick, children }: { on: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} style={{ textTransform: "capitalize", fontSize: 12, fontWeight: 600, padding: "6px 11px", borderRadius: 20, cursor: "pointer", background: on ? "rgba(47,212,189,.12)" : "var(--card)", border: `1px solid ${on ? "rgba(47,212,189,.4)" : "var(--line-2)"}`, color: on ? "var(--brand)" : color ?? "var(--muted)" }}>{children}</button>
  );
}
function Metric({ k, v }: { k: string; v: string | number }) {
  return <div className="card" style={{ padding: "12px 14px", minWidth: 0 }}><div className="faint" style={{ fontSize: 10.5 }}>{k}</div><div className="mono" style={{ fontSize: 13, fontWeight: 700, wordBreak: "break-all" }}>{v}</div></div>;
}
