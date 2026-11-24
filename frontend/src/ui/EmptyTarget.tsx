import { Link } from "react-router-dom";
import { TopBar } from "./Shell";

/** Shown on target-scoped pages when no target is selected yet. */
export function EmptyTarget({ title }: { title: string }) {
  return (
    <>
      <TopBar title={title} />
      <div className="body">
        <div className="card" style={{ padding: 40, textAlign: "center", maxWidth: 480, margin: "40px auto" }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>No target selected</div>
          <div className="faint" style={{ fontSize: 13, marginBottom: 18 }}>Targets keep each engagement — its scans, assets and findings — separate.</div>
          <Link to="/targets" className="btn primary" style={{ display: "inline-flex" }}>Create or pick a target</Link>
        </div>
      </div>
    </>
  );
}
