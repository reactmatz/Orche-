import { useEffect, useState } from "react";
import { TopBar } from "../ui/Shell";
import { IconDownload, IconSearch } from "../ui/icons";
import { api } from "../lib/api";

interface Row { host: string; type: string; target: string; at: string; }

export function Assets() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const scans = await api.scans().catch(() => []);
      const details = await Promise.all(scans.slice(0, 10).map((s) => api.scan(s.id).catch(() => null)));
      const seen = new Set<string>();
      const all: Row[] = [];
      for (const d of details) {
        if (!d) continue;
        for (const a of d.assets) {
          if (seen.has(a.value)) continue;
          seen.add(a.value);
          all.push({ host: a.value, type: a.type, target: d.target, at: a.discoveredAt });
        }
      }
      all.sort((x, y) => x.host.localeCompare(y.host));
      setRows(all);
    })();
  }, []);

  const shown = rows.filter((r) => !q || r.host.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <TopBar title="Assets" sub={`${rows.length} discovered across your scans`}>
        <label className="search" style={{ width: 260 }}><IconSearch size={16} /><input placeholder="Filter hosts…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <button className="btn ghost"><IconDownload size={15} /> Export</button>
      </TopBar>
      <div className="body" style={{ paddingTop: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2.6fr 1fr 1.4fr 1fr", gap: 14, padding: "6px 16px 14px", fontSize: 11, fontWeight: 700, letterSpacing: .6, color: "var(--faint)" }}>
          <span>HOST</span><span>TYPE</span><span>TARGET</span><span>DISCOVERED</span>
        </div>
        <div className="card" style={{ overflow: "hidden" }}>
          {shown.length === 0 && <div className="faint" style={{ padding: "24px 16px", fontSize: 13 }}>No assets yet — run a scan to populate this list.</div>}
          {shown.map((r, i) => (
            <div key={r.host} style={{ display: "grid", gridTemplateColumns: "2.6fr 1fr 1.4fr 1fr", gap: 14, padding: "15px 16px", alignItems: "center", borderBottom: i < shown.length - 1 ? "1px solid var(--line)" : "none" }}>
              <span className="mono" style={{ fontSize: 13, color: "var(--brand)" }}>{r.host}</span>
              <span className="muted" style={{ fontSize: 12 }}>{r.type}</span>
              <span className="muted mono" style={{ fontSize: 12 }}>{r.target}</span>
              <span className="faint" style={{ fontSize: 12 }}>{new Date(r.at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 14 }}>Ports, tech and status fill in once the httpx and naabu modules are wired.</div>
      </div>
    </>
  );
}
