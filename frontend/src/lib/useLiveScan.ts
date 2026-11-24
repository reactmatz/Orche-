import { useEffect, useRef, useState } from "react";
import { HubConnectionBuilder, HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { api, API_BASE, type ScanAsset, type ScanDetail } from "./api";

export type Phase = "loading" | "running" | "done" | "failed";

/** Subscribes to an existing scan's live events and tracks its assets, phase and errors. */
export function useLiveScan(id: string | undefined) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [detail, setDetail] = useState<ScanDetail | null>(null);
  const [assets, setAssets] = useState<ScanAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const conn = useRef<HubConnection | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const c = new HubConnectionBuilder().withUrl(`${API_BASE}/hubs/scan`).withAutomaticReconnect().build();

    c.on("stage", (m: { status: string }) => { if (alive && m.status === "running") setPhase("running"); });
    c.on("asset", (a: ScanAsset) => alive && setAssets((prev) => (prev.some((p) => p.value === a.value) ? prev : [...prev, a])));
    c.on("done", (m: { status: string; error?: string }) => {
      if (!alive) return;
      if (m.status === "failed") { setPhase("failed"); setError(m.error ?? "scan failed"); }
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
        setAssets(d.assets);
        setPhase(d.status === "Done" ? "done" : d.status === "Failed" ? "failed" : "running");
        if (d.status === "Failed") setError(d.error);
      } catch (e) {
        if (alive) { setPhase("failed"); setError(e instanceof Error ? e.message : String(e)); }
      }
    })();

    return () => {
      alive = false;
      if (c.state === HubConnectionState.Connected) c.stop();
    };
  }, [id]);

  return { phase, detail, assets, error };
}
