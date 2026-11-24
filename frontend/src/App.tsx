import { useState } from "react";
import { useScanStream } from "./lib/useScanStream";
import { AssetList } from "./components/AssetList";

export function App() {
  const [target, setTarget] = useState("");
  const { phase, assets, error, start } = useScanStream();
  const running = phase === "running";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = target.trim();
    if (t && !running) start(t);
  }

  return (
    <div className="app">
      <header className="head">
        <h1>Orche</h1>
        <p className="sub">Attack-surface recon. Enter a domain and watch subfinder map its subdomains live.</p>
      </header>

      <form className="bar" onSubmit={submit}>
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="example.com"
          autoFocus
          spellCheck={false}
          aria-label="Target domain"
        />
        <button type="submit" disabled={running || !target.trim()}>
          {running ? "Scanning…" : "Start scan"}
        </button>
      </form>

      <div className="status" data-phase={phase}>
        {phase === "idle" && <span>Idle — no scan yet.</span>}
        {phase === "running" && <span>Running · {assets.length} found</span>}
        {phase === "done" && <span>Done · {assets.length} subdomains</span>}
        {phase === "failed" && <span className="err">Failed · {error}</span>}
      </div>

      <AssetList assets={assets} />
    </div>
  );
}
