import { useEffect, useRef, useState } from "react";
import { HubConnectionBuilder, HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { api, API_BASE, type Finding, type ScanDetail } from "./api";

export type Phase = "loading" | "running" | "done" | "failed" | "stopped";
export interface StageState { status: string; count?: number; note?: string; }
export interface LogLine { tool: string; line: string; }

const STAGE_ORDER = ["subfinder", "httpx", "naabu", "nuclei"];

/** Subscribes to a scan's live pipeline events and tracks stages, logs, assets and findings. */
export function useLiveScan(id: string | undefined) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [detail, setDetail] = useState<ScanDetail | null>(null);
  const [assets, setAssets] = useState<string[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [stages, setStages] = useState<Record<string, StageState>>({});
  const [error, setError] = useState<string | null>(null);
  const conn = useRef<HubConnection | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const c = new HubConnectionBuilder().withUrl(`${API_BASE}/hubs/scan`).withAutomaticReconnect().build();

    c.on("started", () => alive && setPhase("running"));
    c.on("stage", (m: { name: string; status: string; extra?: { count?: number; note?: string } }) =>
      alive && setStages((s) => ({ ...s, [m.name]: { status: m.status, count: m.extra?.count, note: m.extra?.note } })));
    c.on("log", (m: LogLine) => alive && setLogs((l) => (l.length > 500 ? [...l.slice(-500), m] : [...l, m])));
    c.on("asset", (a: { value: string }) => alive && setAssets((prev) => (prev.includes(a.value) ? prev : [...prev, a.value])));
    c.on("finding", (f: Finding) => alive && setFindings((prev) => [...prev, f]));
    c.on("done", (m: { status: string; error?: string }) => {
      if (!alive) return;
      if (m.status === "failed") { setPhase("failed"); setError(m.error ?? "scan failed"); }
      else if (m.status === "stopped") setPhase("stopped");
      else setPhase("done");
    });

    (async () => {
      try {
        await c.start();
        await c.invoke("Subscribe", id);
        conn.current = c;
        const d = await api.scan(id);
        if (!alive) return;
        setDetail(d);
        // Seed from persisted state (so a past scan is viewable, not just live ones).
        setAssets(d.assets.map((a) => a.value));
        setFindings(d.findings);
        setLogs([
          ...d.assets.map((a) => ({ tool: "subfinder", line: a.value })),
          ...d.findings.map((f) => ({ tool: "nuclei", line: `[${f.severity}] ${f.title} — ${f.matchedAt ?? f.host}` })),
        ]);
        if (d.status === "Done" || d.status === "Failed" || d.status === "Stopped") {
          setStages((s) => ({
            subfinder: s.subfinder ?? { status: "done", count: d.assets.length },
            nuclei: s.nuclei ?? { status: d.findings.length ? "done" : "skipped", count: d.findings.length },
            ...s,
          }));
        }
        setPhase(d.status === "Done" ? "done" : d.status === "Failed" ? "failed" : d.status === "Stopped" ? "stopped" : "running");
        if (d.status === "Failed") setError(d.error);
      } catch (e) {
        if (alive) { setPhase("failed"); setError(e instanceof Error ? e.message : String(e)); }
      }
    })();

    return () => { alive = false; if (c.state === HubConnectionState.Connected) c.stop(); };
  }, [id]);

  return { phase, detail, assets, findings, logs, stages, error, stageOrder: STAGE_ORDER };
}
