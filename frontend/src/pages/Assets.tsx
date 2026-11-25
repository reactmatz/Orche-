import { useEffect, useState } from "react";
import { TopBar } from "../ui/Shell";
import { EmptyTarget } from "../ui/EmptyTarget";
import { IconDownload, IconSearch } from "../ui/icons";
import { api, type TargetAsset } from "../lib/api";
import { useTargets } from "../lib/targets";

export function Assets() {
  const { active } = useTargets();
  const [rows, setRows] = useState<TargetAsset[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!active) return;
    setRows([]);
    api.targetAssets(active.id).then(setRows).catch(() => setRows([]));
  }, [active?.id]);

  if (!active) return <EmptyTarget title="Assets" />;

  const shown = rows.filter((r) => !q || r.value.toLowerCase().includes(q.toLowerCase()));

  function exportList() {
    const blob = new Blob([shown.map((r) => r.value).join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${active!.name.replace(/\s+/g, "-")}-assets.txt`; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <TopBar title="Assets" sub={`${active.name} · ${rows.length} discovered`}>
        <label className="search" style={{ width: 260 }}><IconSearch size={16} /><input placeholder="Filter hosts…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <button className="btn ghost" onClick={exportList} title="Export as a target list for Burp/Caido"><IconDownload size={15} /> Export</button>
      </TopBar>
      <div className="body" style={{ paddingTop: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "2.4fr .7fr 1.2fr 1.4fr", gap: 14, padding: "6px 16px 14px", fontSize: 11, fontWeight: 700, letterSpacing: .6, color: "var(--faint)" }}>
          <span>HOST</span><span>STATUS</span><span>PORTS</span><span>TECH</span>
        </div>
        <div className="card" style={{ overflow: "hidden" }}>
          {shown.length === 0 && <div className="faint" style={{ padding: "24px 16px", fontSize: 13 }}>No assets yet — run a scan to populate this list.</div>}
          {shown.map((r, i) => (
            <div key={r.value} style={{ display: "grid", gridTemplateColumns: "2.4fr .7fr 1.2fr 1.4fr", gap: 14, padding: "15px 16px", alignItems: "center", borderBottom: i < shown.length - 1 ? "1px solid var(--line)" : "none" }}>
              <span className="mono" style={{ fontSize: 13, color: r.live ? "var(--brand)" : "var(--text)" }}>{r.value}</span>
              <span style={{ fontSize: 12, color: r.status ? (r.status < 300 ? "var(--brand)" : r.status < 400 ? "var(--med)" : "var(--high)") : "var(--faint)" }}>{r.status ? `● ${r.status}` : "—"}</span>
              <span className="mono faint" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.ports ? r.ports.replace(/,/g, "·") : "—"}</span>
              <span className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title || r.tech || "—"}</span>
            </div>
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 14 }}>Status/tech come from httpx, ports from naabu — install them in Settings. Export hands this list to Burp/Caido.</div>
      </div>
    </>
  );
}
