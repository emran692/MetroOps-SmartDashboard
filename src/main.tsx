import { Toaster } from "@/components/ui/sonner";
import AuthPage from "@/pages/Auth";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { useEffect } from "react";
import "./index.css";

// ⛔ Temporarily comment out instrumentation to prevent concurrent render crash
// import { InstrumentationProvider } from "@/instrumentation.tsx";

import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import AdminDashboard from "@/pages/AdminDashboard";
import OperatorDashboard from "@/pages/OperatorDashboard";
import OCCDashboard from "@/pages/OCCDashboard";
import DepotSupervisor from "@/pages/DepotSupervisor";
import MaintenanceEngineer from "@/pages/MaintenanceEngineer";
import CleaningSupervisor from "@/pages/CleaningSupervisor";
import FleetPlanningManager from "@/pages/FleetPlanningManager";
import BrandingDashboard from "@/pages/BrandingDashboard";
import ExecutiveDashboard from "@/pages/ExecutiveDashboard";
import AnalyticsDashboard from "@/pages/AnalyticsDashboard";

function RouteSyncer() {
  const location = useLocation();

  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*"
    );
  }, [location.pathname]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* <InstrumentationProvider> ⛔ disabled for demo stability */}
    <BrowserRouter>
      <RouteSyncer />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard/operator" element={<OperatorDashboard />} />
        <Route path="/dashboard/admin" element={<AdminDashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route
          path="/auth"
          element={<AuthPage redirectAfterAuth="/dashboard/operator" />}
        />
        <Route path="/roles/occ" element={<OCCDashboard />} />
        <Route path="/roles/depot" element={<DepotSupervisor />} />
        <Route path="/roles/maintenance" element={<MaintenanceEngineer />} />
        <Route path="/roles/cleaning" element={<CleaningSupervisor />} />
        <Route path="/roles/planning" element={<FleetPlanningManager />} />
        <Route path="/roles/branding" element={<BrandingDashboard />} />
        <Route path="/roles/executive" element={<ExecutiveDashboard />} />
        <Route path="/analytics" element={<AnalyticsDashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
    {/* </InstrumentationProvider> */}
  </StrictMode>
);
