import { NavLink, Outlet } from "react-router-dom";
import { IconAssets, IconDashboard, IconFindings, IconGraph, IconReport, IconScan, IconSettings } from "./icons";

const LOGO = (
  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 2l12 7v14l-12 7L4 23V9z" fill="none" stroke="#2fd4bd" strokeWidth="1.7" />
    <circle cx="16" cy="16" r="3.2" fill="#2fd4bd" />
    <path d="M16 16l7-4" stroke="#2fd4bd" strokeWidth="1.6" />
    <circle cx="16" cy="16" r="7.5" fill="none" stroke="#2fd4bd" strokeWidth="1" opacity=".4" />
  </svg>
);

const links = [
  { to: "/", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/scan", label: "Scans", icon: IconScan, end: false },
  { to: "/assets", label: "Assets", icon: IconAssets, end: false },
  { to: "/findings", label: "Findings", icon: IconFindings, end: false },
  { to: "/graph", label: "Attack graph", icon: IconGraph, end: false },
  { to: "/reports", label: "Reports", icon: IconReport, end: false },
];

export function Shell() {
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">{LOGO}<b>Orche</b></div>
        <div className="side-label">RECON</div>
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "on" : "")}>
              <l.icon /> {l.label}
            </NavLink>
          ))}
        </nav>
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
          <nav className="nav">
            <NavLink to="/settings" className={({ isActive }) => (isActive ? "on" : "")}><IconSettings /> Settings</NavLink>
          </nav>
          <div className="side-foot">
            <span className="avatar">M</span>
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>reactmatz</div>
              <div style={{ fontSize: 11, color: "var(--faint)" }}>Operator</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}

export function TopBar({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="top">
      <div className="grow"><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div>
      {children}
    </header>
  );
}
