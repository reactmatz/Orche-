import type { ScanAsset } from "../lib/api";

export function AssetList({ assets }: { assets: ScanAsset[] }) {
  if (assets.length === 0) return null;
  return (
    <ul className="assets">
      {assets.map((a) => (
        <li key={a.value} className="asset">
          <span className="dot" aria-hidden />
          <span className="val">{a.value}</span>
          <span className="tag">{a.type}</span>
        </li>
      ))}
    </ul>
  );
}
