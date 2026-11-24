import { TopBar } from "../ui/Shell";

/** Attack graph: target → hosts → findings. Static sample layout until the live graph is wired. */
export function Graph() {
  const hosts = [
    { y: 20, host: "api.example.com", dot: "var(--crit)" },
    { y: 40, host: "www.example.com", dot: "var(--brand)" },
    { y: 60, host: "blog.example.com", dot: "var(--high)" },
    { y: 80, host: "staging.example.com", dot: "var(--med)" },
  ];
  const finds = [
    { y: 16, label: "Exposed .git", color: "var(--crit)" },
    { y: 28, label: "CORS any origin", color: "var(--high)" },
    { y: 44, label: "Missing headers", color: "var(--med)" },
    { y: 62, label: "Subdomain takeover", color: "var(--high)" },
  ];

  return (
    <>
      <TopBar title="Attack graph" sub="target → hosts → findings · sample layout" />
      <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "radial-gradient(circle at 50% 40%, rgba(47,212,189,.04), transparent 60%)" }}>
        <svg viewBox="0 0 1088 760" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden="true">
          <g fill="none" stroke="rgba(217,223,228,.18)" strokeWidth="1.5">
            <path d="M150 380 C 260 380, 260 160, 400 160" /><path d="M150 380 C 260 380, 260 310, 400 310" />
            <path d="M150 380 C 260 380, 260 460, 400 460" /><path d="M150 380 C 260 380, 260 610, 400 610" />
          </g>
          <g fill="none" strokeWidth="1.5">
            <path d="M560 160 C 660 160, 660 125, 760 125" stroke="rgba(255,93,108,.5)" />
            <path d="M560 160 C 660 160, 660 215, 760 215" stroke="rgba(255,138,76,.45)" />
            <path d="M560 310 C 660 310, 660 335, 760 335" stroke="rgba(245,196,81,.4)" />
            <path d="M560 460 C 660 460, 660 475, 760 475" stroke="rgba(255,138,76,.45)" />
          </g>
        </svg>

        <div style={{ position: "absolute", left: "4.5%", top: "44%", transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: 10, background: "#19303a", border: "1.5px solid var(--brand)", borderRadius: 13, padding: "13px 16px", boxShadow: "0 8px 28px rgba(0,0,0,.35)" }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--brand)" }} />
          <div><div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>example.com</div><div className="faint" style={{ fontSize: 11 }}>target</div></div>
        </div>

        {hosts.map((h) => (
          <div key={h.host} style={{ position: "absolute", left: "36.7%", top: `${h.y}%`, transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: 9, background: "var(--card)", border: "1px solid var(--line-2)", borderRadius: 11, padding: "11px 14px" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: h.dot }} />
            <span className="mono" style={{ fontSize: 12.5 }}>{h.host}</span>
          </div>
        ))}

        {finds.map((f) => (
          <div key={f.label} style={{ position: "absolute", left: "69.8%", top: `${f.y}%`, transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: 8, background: "color-mix(in srgb, " + f.color + " 10%, transparent)", border: `1px solid color-mix(in srgb, ${f.color} 40%, transparent)`, borderRadius: 10, padding: "9px 13px" }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: f.color }} />
            <span style={{ fontSize: 12, color: f.color, fontWeight: 600 }}>{f.label}</span>
          </div>
        ))}

        <div style={{ position: "absolute", right: 22, bottom: 20, display: "flex", gap: 16, background: "var(--card)", border: "1px solid var(--line-2)", borderRadius: 11, padding: "11px 16px" }}>
          <span className="row muted" style={{ gap: 7, fontSize: 11.5 }}><span style={{ width: 9, height: 9, borderRadius: "50%", background: "var(--brand)" }} />Target / host</span>
          <span className="row muted" style={{ gap: 7, fontSize: 11.5 }}><span style={{ width: 9, height: 9, borderRadius: 2, background: "var(--crit)" }} />Finding</span>
        </div>
      </div>
    </>
  );
}
