import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { IconAssets, IconDashboard, IconFindings, IconGraph, IconReport, IconScan, IconSettings } from "./icons";
import { useTargets } from "../lib/targets";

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

function TargetSwitcher() {
  const { targets, active, setActive } = useTargets();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: "relative", padding: "0 4px 14px" }}>
      <button className="tsw" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: active ? "var(--brand)" : "var(--faint)", flex: "0 0 8px" }} />
        <span className="grow" style={{ textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{active?.name ?? "No target"}</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--faint)" strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 10 }} />
          <div role="listbox" style={{ position: "absolute", top: "100%", left: 4, right: 4, zIndex: 11, background: "var(--card-2)", border: "1px solid var(--line-2)", borderRadius: 10, padding: 6, boxShadow: "0 12px 32px rgba(0,0,0,.45)" }}>
            {targets.length === 0 && <div className="faint" style={{ fontSize: 12, padding: "8px 10px" }}>No targets yet.</div>}
            {targets.map((t) => (
              <button key={t.id} role="option" aria-selected={t.id === active?.id} onClick={() => { setActive(t.id); setOpen(false); }}
                style={{ display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "9px 10px", background: t.id === active?.id ? "rgba(47,212,189,.12)" : "transparent", border: "none", borderRadius: 7, color: t.id === active?.id ? "var(--brand)" : "var(--text)", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                <span className="grow" style={{ textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
                <span className="faint" style={{ fontSize: 11 }}>{t.assets}</span>
              </button>
            ))}
            <button onClick={() => { setOpen(false); nav("/targets"); }} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 10px", marginTop: 4, borderTop: "1px solid var(--line)", background: "transparent", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              Manage targets
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Shell() {
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">{LOGO}<b>Orche</b></div>
        <TargetSwitcher />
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
