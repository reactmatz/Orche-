// In dev, Vite proxies /api and /hubs to the backend. In the packaged desktop app
// the webview has no proxy, so it calls the sidecar API directly on loopback.
export const API_BASE = import.meta.env.DEV ? "" : "http://127.0.0.1:5174";

export interface ModuleInfo { name: string; description: string; installed: boolean; }
export interface ScanSummary { id: string; target: string; module: string; status: string; createdAt: string; finishedAt: string | null; count: number; }
export interface ScanAsset { value: string; type: string; discoveredAt: string; }
export interface ScanDetail extends Omit<ScanSummary, "count"> { error: string | null; assets: ScanAsset[]; }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  modules: () => fetch(`${API_BASE}/api/modules`).then(json<ModuleInfo[]>),
  scans: () => fetch(`${API_BASE}/api/scans`).then(json<ScanSummary[]>),
  scan: (id: string) => fetch(`${API_BASE}/api/scans/${id}`).then(json<ScanDetail>),
  startScan: (target: string, module = "subfinder") =>
    fetch(`${API_BASE}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, module }),
    }).then(json<{ id: string }>),
};
