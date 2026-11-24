// Thin client for the Orche API. Paths are proxied to the backend by Vite in dev.
export interface ModuleInfo { name: string; description: string; installed: boolean; }
export interface ScanSummary { id: string; target: string; module: string; status: string; createdAt: string; finishedAt: string | null; count: number; }
export interface ScanAsset { value: string; type: string; discoveredAt: string; }
export interface ScanDetail extends Omit<ScanSummary, "count"> { error: string | null; assets: ScanAsset[]; }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  modules: () => fetch("/api/modules").then(json<ModuleInfo[]>),
  scans: () => fetch("/api/scans").then(json<ScanSummary[]>),
  scan: (id: string) => fetch(`/api/scans/${id}`).then(json<ScanDetail>),
  startScan: (target: string, module = "subfinder") =>
    fetch("/api/scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, module }),
    }).then(json<{ id: string }>),
};
