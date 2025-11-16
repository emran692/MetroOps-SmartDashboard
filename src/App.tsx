import { Route, Routes, BrowserRouter as Router } from "react-router";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import FleetOverviewPage from "./pages/FleetOverviewPage";
import AlertsPage from "./pages/AlertsPage";
import CertificatesPage from "./pages/CertificatesPage";
import JobCardsPage from "./pages/JobCardsPage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        {/* Protected Routes */}
        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<FleetOverviewPage />} />{" "}
          {/* Default route for dashboard */}
          <Route path="fleet" element={<FleetOverviewPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="certificates" element={<CertificatesPage />} />
          <Route path="jobcards" element={<JobCardsPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;
