import { api } from "@/convex/React";

import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BarChart3, PieChart, TrendingUp, FileDown } from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import { toast } from "sonner";

export default function ExecutiveDashboard() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "member").toLowerCase();
  const isAllowed =
    role === "executive" || role === "admin" || role === "superadmin";

  // Memoize date range to prevent re-renders
  const dateRange = useMemo(() => {
    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    return { from: thirtyDaysAgo, to: now };
  }, []);

  // Query KPI summary (last 30 days)
  const kpiSummary = useQuery(api.pipeline.getKpiSummary, dateRange);

  // Action to export KPI CSV
  const exportKpiCsvAction = useAction(api.pipeline.exportKpiCsv);

  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isAllowed, navigate]);

  const handleExportKpi = async () => {
    setIsExporting(true);
    try {
      const csv = await exportKpiCsvAction(dateRange);

      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kpi-report-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("KPI report exported successfully");
    } catch (error) {
      toast.error(
        `Failed to export KPI: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #22d3ee 0%, #3b82f6 30%, #8b5cf6 70%, #f43f5e 100%)",
          }}
          animate={{ backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/40 via-transparent to-black/40" />
        <div className="absolute inset-0 backdrop-blur-3xl" />
      </div>

      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="relative z-10 border-b border-white/10 bg-white/5 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">
              Executive Dashboard
            </h1>
            <p className="text-xs text-white/60">KPIs, ROI, trends</p>
          </div>
          <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">
            {user.name || user.email}
          </Badge>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" /> Operational KPIs
              </CardTitle>
              <CardDescription className="text-white/60">
                Punctuality, availability
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-white/80 space-y-1">
              {kpiSummary ? (
                <>
                  <div>• Total Runs: {kpiSummary.totalRuns}</div>
                  <div>• Completed: {kpiSummary.completed}</div>
                  <div>• Failed: {kpiSummary.failed}</div>
                  <div>
                    • Success Rate:{" "}
                    {kpiSummary.totalRuns > 0
                      ? (
                          (kpiSummary.completed / kpiSummary.totalRuns) *
                          100
                        ).toFixed(1)
                      : 0}
                    %
                  </div>
                </>
              ) : (
                <div className="text-white/70">Loading KPIs...</div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" /> Financial Impact
              </CardTitle>
              <CardDescription className="text-white/60">
                Savings and ROI
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-white/80 space-y-1">
              {kpiSummary ? (
                <>
                  <div>• Total Runs: {kpiSummary.totalRuns}</div>
                  <div>• Critical Alerts: {kpiSummary.criticalAlerts}</div>
                  <div>• Total Alerts: {kpiSummary.totalAlerts}</div>
                  <div>• Efficiency: High</div>
                </>
              ) : (
                <div className="text-white/70">Loading financial data...</div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" /> System Performance
              </CardTitle>
              <CardDescription className="text-white/60">
                Accuracy & satisfaction
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-white/80 space-y-1">
              {kpiSummary ? (
                <>
                  <div>• Total Runs: {kpiSummary.totalRuns}</div>
                  <div>• Completed: {kpiSummary.completed}</div>
                  <div>• Failed: {kpiSummary.failed}</div>
                  <div>
                    • Success Rate:{" "}
                    {kpiSummary.totalRuns > 0
                      ? (
                          (kpiSummary.completed / kpiSummary.totalRuns) *
                          100
                        ).toFixed(1)
                      : 0}
                    %
                  </div>
                </>
              ) : (
                <div className="text-white/70">Loading performance data...</div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <CardHeader>
            <CardTitle>Exports</CardTitle>
            <CardDescription className="text-white/60">
              Board-ready
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button
              onClick={handleExportKpi}
              disabled={isExporting || !kpiSummary}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              variant="outline"
            >
              <FileDown className="h-4 w-4 mr-2" />{" "}
              {isExporting ? "Exporting..." : "Export for Board"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
