// Publishes the ASP.NET Core API as a self-contained single file and places it in
// src-tauri/binaries/ with the Rust target-triple suffix Tauri expects for a sidecar.
import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");                       // frontend/
const apiProj = join(root, "..", "backend", "src", "Orche.Api");
const outDir = join(root, "src-tauri", "binaries");
const tmp = join(root, "src-tauri", ".api-publish");

// Rust host triple → .NET RID
const RID = {
  "x86_64-pc-windows-msvc": "win-x64",
  "aarch64-pc-windows-msvc": "win-arm64",
  "x86_64-unknown-linux-gnu": "linux-x64",
  "aarch64-unknown-linux-gnu": "linux-arm64",
  "x86_64-apple-darwin": "osx-x64",
  "aarch64-apple-darwin": "osx-arm64",
};

function hostTriple() {
  const out = execSync("rustc -Vv").toString();
  const m = out.match(/host:\s*(\S+)/);
  if (!m) throw new Error("could not read rustc host triple");
  return m[1];
}

const triple = hostTriple();
const rid = RID[triple];
if (!rid) throw new Error(`unmapped triple ${triple} — add it to publish-sidecar.mjs`);
const isWin = triple.includes("windows");
const ext = isWin ? ".exe" : "";

console.log(`> publishing Orche.Api for ${rid} (${triple})`);
execSync(
  `dotnet publish "${apiProj}" -c Release -r ${rid} --self-contained true ` +
  `-p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o "${tmp}"`,
  { stdio: "inherit" },
);

mkdirSync(outDir, { recursive: true });
const src = join(tmp, `Orche.Api${ext}`);
if (!existsSync(src)) throw new Error(`published binary not found at ${src}`);
const dest = join(outDir, `orche-api-${triple}${ext}`);
copyFileSync(src, dest);
console.log(`> sidecar ready: ${dest}`);
