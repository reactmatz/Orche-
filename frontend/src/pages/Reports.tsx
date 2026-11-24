import { TopBar } from "../ui/Shell";
import { IconDownload } from "../ui/icons";
import { SAMPLE_FINDINGS } from "../lib/sample";

/** Report preview (HackerOne style) for the top finding. AI drafting wires in with the report generator. */
export function Reports() {
  const f = SAMPLE_FINDINGS[0];
  return (
    <>
      <TopBar title="Report" sub="AI-drafted · HackerOne format · sample">
        <button className="btn ghost">Copy</button>
        <button className="btn primary"><IconDownload size={15} /> Export PDF</button>
      </TopBar>
      <div className="body" style={{ display: "flex", justifyContent: "center" }}>
        <div className="card" style={{ width: "100%", maxWidth: 760, padding: "40px 44px" }}>
          <div className="row" style={{ gap: 10, marginBottom: 18 }}>
            <span className={`sev ${f.severity}`}>{f.severity.toUpperCase()} · CVSS {f.cvss}</span>
            <span className="mono faint" style={{ fontSize: 11.5 }}>{f.cwe} · KEV</span>
          </div>
          <h1 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 800, letterSpacing: "-.6px", lineHeight: 1.25 }}>{f.title} on {f.host} leaks full source history</h1>
          <div className="faint" style={{ fontSize: 13, marginBottom: 26, paddingBottom: 22, borderBottom: "1px solid var(--line)" }}>example.com · reported by reactmatz · {new Date().toLocaleDateString()}</div>

          <Section title="SUMMARY"><p style={pstyle}>The production host <code style={cstyle}>{f.host}</code> serves its <code style={cstyle}>.git</code> directory. An unauthenticated attacker can download the repository and reconstruct the complete source code, commit history and any secrets committed to it.</p></Section>
          <Section title="STEPS TO REPRODUCE">
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.9, color: "#c3cbd4" }}>
              <li>Request <code style={cstyle}>https://{f.host}/.git/HEAD</code> — returns a ref.</li>
              <li>Run <code style={cstyle}>git-dumper</code> against the <code style={cstyle}>/.git/</code> path.</li>
              <li>The full repository, including <code style={cstyle}>.env</code>, is reconstructed locally.</li>
            </ol>
          </Section>
          <Section title="IMPACT"><p style={pstyle}>Source disclosure exposes internal API routes and hard-coded credentials, enabling account takeover and lateral movement into the backend.</p></Section>
          <Section title="REMEDIATION">
            <div className="mono" style={{ background: "var(--term)", border: "1px solid var(--line-2)", borderRadius: 10, padding: 16, fontSize: 12.5, lineHeight: 1.7, color: "#c3cbd4" }}>
              <div className="faint"># block dotfiles at the edge</div>
              <div>location ~ /\.git &#123; <span style={{ color: "var(--high)" }}>deny all</span>; return 404; &#125;</div>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

const pstyle: React.CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.7, color: "#c3cbd4" };
const cstyle: React.CSSProperties = { fontFamily: "'JetBrains Mono', monospace", color: "var(--text)" };
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div style={{ marginBottom: 24 }}><h2 style={{ fontSize: 13, fontWeight: 700, color: "var(--brand)", letterSpacing: .4, margin: "0 0 10px" }}>{title}</h2>{children}</div>;
}
