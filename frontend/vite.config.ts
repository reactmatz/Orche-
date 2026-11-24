import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server on 5173; /api and /hubs proxy to the ASP.NET Core API on 5174 (browser dev).
// In the packaged desktop app the webview calls the sidecar API directly (see src/lib/api.ts).
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://127.0.0.1:5174",
      "/hubs": { target: "http://127.0.0.1:5174", ws: true },
    },
    watch: { ignored: ["**/src-tauri/**"] },
  },
});
