import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev server on 5173; API + SignalR hub proxied to the ASP.NET Core app on 5174.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5174",
      "/hubs": { target: "http://localhost:5174", ws: true },
    },
  },
});
