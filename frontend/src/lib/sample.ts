// Placeholder data for the screens whose scanners aren't wired yet (nuclei → findings, graph, reports).
// Replace with live API data as each module is ported. Kept in one place so it's easy to delete later.
export type Sev = "critical" | "high" | "medium" | "low" | "info";

export interface SampleFinding {
  id: string; title: string; host: string; severity: Sev;
  cvss: number; epss: number; cwe: string; cve?: string; kev?: boolean;
  source: string; description: string;
}

export const SAMPLE_FINDINGS: SampleFinding[] = [
  { id: "f1", title: "Exposed .git directory", host: "api.example.com", severity: "critical", cvss: 9.1, epss: 42, cwe: "CWE-538", kev: true, source: "nuclei · exposed-git", description: "The web server exposes a readable .git folder. The full repository history can be reconstructed, leaking source code and secrets." },
  { id: "f2", title: "Subdomain takeover (dangling CNAME)", host: "blog.example.com", severity: "high", cvss: 8.2, epss: 18, cwe: "CWE-350", source: "nuclei · takeover", description: "A dangling CNAME points to an unclaimed third-party host that an attacker can register and serve content from." },
  { id: "f3", title: "CORS misconfiguration — reflects any origin", host: "api.example.com", severity: "high", cvss: 7.5, epss: 9, cwe: "CWE-942", source: "nuclei · cors", description: "The API reflects the Origin header and allows credentials, letting any site read authenticated responses." },
  { id: "f4", title: "Outdated nginx", host: "api.example.com", severity: "high", cvss: 7.1, epss: 31, cwe: "CWE-1104", cve: "CVE-2024-7347", source: "nuclei · tech", description: "The server runs a version with a known, patched vulnerability." },
  { id: "f5", title: "Missing security headers (CSP, HSTS)", host: "www.example.com", severity: "medium", cvss: 5.3, epss: 4, cwe: "CWE-693", source: "nuclei · headers", description: "Responses lack Content-Security-Policy and Strict-Transport-Security." },
  { id: "f6", title: "Directory listing enabled", host: "cdn.example.com", severity: "medium", cvss: 5.0, epss: 3, cwe: "CWE-548", source: "nuclei · misconfig", description: "The server lists directory contents, exposing file names that should stay private." },
];

export const SEV_COUNT: Record<Sev, number> = { critical: 1, high: 3, medium: 6, low: 5, info: 2 };
export const SEV_COLOR: Record<Sev, string> = {
  critical: "var(--crit)", high: "var(--high)", medium: "var(--med)", low: "var(--low)", info: "var(--info)",
};
