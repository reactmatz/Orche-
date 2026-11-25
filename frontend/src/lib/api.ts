// In dev, Vite proxies /api and /hubs to the backend. In the packaged desktop app the
// webview has no proxy, so it calls the sidecar API directly on loopback.
export const API_BASE = import.meta.env.DEV ? "" : "http://127.0.0.1:5174";

export interface ModuleInfo { name: string; description: string; installed: boolean; }
export interface ToolInfo { name: string; description: string; hint: string | null; installed: boolean; managed: boolean; }
export interface TargetSummary { id: string; name: string; scope: string; note: string; createdAt: string; scans: number; assets: number; }
export interface TargetDetail { id: string; name: string; scope: string; note: string; createdAt: string; roots: string[]; }
export interface ScanSummary { id: string; input: string; module: string; status: string; createdAt: string; finishedAt: string | null; count: number; }
export interface ScanAsset { value: string; type: string; live?: boolean; status?: number | null; title?: string | null; tech?: string | null; url?: string | null; ports?: string | null; discoveredAt: string; }
export type TargetAsset = ScanAsset;
export interface Finding { id?: string; host: string; title: string; severity: string; templateId: string; cwe?: string | null; cve?: string | null; matchedAt?: string | null; state?: string; note?: string; starred?: boolean; createdAt?: string; }
export type FindingPatch = { state?: string; note?: string; starred?: boolean };
export interface ScanDetail { id: string; targetId: string; input: string; module: string; status: string; error: string | null; createdAt: string; finishedAt: string | null; assets: ScanAsset[]; findings: Finding[]; }

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}
const empty = async (res: Response) => { if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `${res.status}`); };
const post = (path: string, body: unknown) => fetch(`${API_BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  modules: () => fetch(`${API_BASE}/api/modules`).then(json<ModuleInfo[]>),

  tools: () => fetch(`${API_BASE}/api/tools`).then(json<ToolInfo[]>),
  installTool: (name: string) => post(`/api/tools/${name}/install`, {}).then(json<{ name: string; version: string }>),
  installAll: () => post("/api/tools/install-all", {}).then(json<{ name: string; ok: boolean; version?: string; error?: string }[]>),

  targets: () => fetch(`${API_BASE}/api/targets`).then(json<TargetSummary[]>),
  target: (id: string) => fetch(`${API_BASE}/api/targets/${id}`).then(json<TargetDetail>),
  createTarget: (name: string, scope: string, note = "") => post("/api/targets", { name, scope, note }).then(json<{ id: string }>),
  updateTarget: (id: string, patch: { name?: string; scope?: string; note?: string }) =>
    fetch(`${API_BASE}/api/targets/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).then(empty),
  deleteTarget: (id: string) => fetch(`${API_BASE}/api/targets/${id}`, { method: "DELETE" }).then(empty),
  targetScans: (id: string) => fetch(`${API_BASE}/api/targets/${id}/scans`).then(json<ScanSummary[]>),
  targetAssets: (id: string) => fetch(`${API_BASE}/api/targets/${id}/assets`).then(json<TargetAsset[]>),
  targetFindings: (id: string) => fetch(`${API_BASE}/api/targets/${id}/findings`).then(json<Finding[]>),

  scan: (id: string) => fetch(`${API_BASE}/api/scans/${id}`).then(json<ScanDetail>),
  startScan: (targetId: string, input: string, preset = "full") =>
    post("/api/scans", { targetId, input, preset }).then(json<{ id: string }>),
  stopScan: (id: string) => post(`/api/scans/${id}/stop`, {}).then(json<{ stopped: boolean }>),
  deleteScan: (id: string) => fetch(`${API_BASE}/api/scans/${id}`, { method: "DELETE" }).then(empty),

  updateFinding: (id: string, patch: FindingPatch) =>
    fetch(`${API_BASE}/api/findings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).then(empty),
  deleteFinding: (id: string) => fetch(`${API_BASE}/api/findings/${id}`, { method: "DELETE" }).then(empty),
};
