import React from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider, Navigate } from "react-router-dom";
import { Shell } from "./ui/Shell";
import { TargetProvider } from "./lib/targets";
import { Dashboard } from "./pages/Dashboard";
import { Targets } from "./pages/Targets";
import { ScanHistory } from "./pages/ScanHistory";
import { NewScan } from "./pages/NewScan";
import { ScanLive } from "./pages/ScanLive";
import { Assets } from "./pages/Assets";
import { Findings } from "./pages/Findings";
import { Graph } from "./pages/Graph";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import "./app.css";

// Hash routing so deep links work the same in the browser and the packaged desktop webview.
const router = createHashRouter([
  {
    path: "/",
    element: <Shell />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "targets", element: <Targets /> },
      { path: "scan", element: <ScanHistory /> },
      { path: "scan/new", element: <NewScan /> },
      { path: "scan/:id", element: <ScanLive /> },
      { path: "assets", element: <Assets /> },
      { path: "findings", element: <Findings /> },
      { path: "graph", element: <Graph /> },
      { path: "reports", element: <Reports /> },
      { path: "settings", element: <Settings /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <TargetProvider>
      <RouterProvider router={router} />
    </TargetProvider>
  </React.StrictMode>,
);
