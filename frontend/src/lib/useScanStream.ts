import { useEffect, useRef, useState } from "react";
import { HubConnectionBuilder, HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { api, type ScanAsset } from "./api";

export type Phase = "idle" | "running" | "done" | "failed";

/** Subscribes to a scan's live events and keeps the growing asset list in state. */
export function useScanStream() {
  const [scanId, setScanId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [assets, setAssets] = useState<ScanAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const conn = useRef<HubConnection | null>(null);

  async function start(target: string, module = "subfinder") {
    setAssets([]); setError(null); setPhase("running");
    try {
      const { id } = await api.startScan(target, module);
      setScanId(id);

      const c = new HubConnectionBuilder().withUrl("/hubs/scan").withAutomaticReconnect().build();
      c.on("stage", (m: { status: string }) => setPhase(m.status === "running" ? "running" : phase));
      c.on("asset", (a: ScanAsset) => setAssets((prev) => [...prev, a]));
      c.on("done", (m: { status: string; error?: string }) => {
        if (m.status === "failed") { setPhase("failed"); setError(m.error ?? "scan failed"); }
        else setPhase("done");
      });
      await c.start();
      await c.invoke("Subscribe", id);
      conn.current = c;

      // Catch anything found between POST and the subscription landing.
      const detail = await api.scan(id);
      setAssets((prev) => {
        const seen = new Set(prev.map((a) => a.value));
        return [...prev, ...detail.assets.filter((a) => !seen.has(a.value))];
      });
      if (detail.status === "Done") setPhase("done");
      if (detail.status === "Failed") { setPhase("failed"); setError(detail.error); }
    } catch (e) {
      setPhase("failed");
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => () => { if (conn.current?.state === HubConnectionState.Connected) conn.current.stop(); }, []);

  return { scanId, phase, assets, error, start };
}
