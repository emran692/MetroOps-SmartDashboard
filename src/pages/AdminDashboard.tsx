// src/pages/AdminDashboard.tsx — safe version (no crash, no blink)
import { api } from "@/convex/React";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@/convex/React";
import { useNavigate } from "react-router";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  Train,
  AlertTriangle,
  TrendingUp,
  Clock,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle2,
  History,
  BarChart3,
  Database,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FleetOverview from "@/components/FleetOverview";
import AlertsPanel from "@/components/AlertsPanel";
import CertificatesPanel from "@/components/CertificatesPanel";
import JobCardsPanel from "@/components/JobCardsPanel";
import NightlyStatusPanel from "@/components/NightlyStatusPanel";
import NotificationPanel from "@/components/NotificationPanel";

// ✅ Local ErrorBoundary with friendly fallback
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: undefined };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mb-6">
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-lg p-4 text-white">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-300 mt-0.5" />
              <div>
                <div className="font-semibold">
                  We couldn’t load this section
                </div>
                <div className="text-sm text-white/70">
                  Please try again. If the issue persists, contact support.
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    onClick={() => window.location.reload()}
                  >
                    Retry
                  </Button>
                  {this.state.error?.message && (
                    <span className="text-xs text-white/50">
                      Details: {this.state.error.message}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AdminDashboard() {
  const { isLoading, isAuthenticated, user, signOut } = useAuth();
  const navigate = useNavigate();

  // ✅ Safe fallback for all queries
  const fleetStats = useQuery(api.trainsets.getFleetStats) || {};
  const latestRun = useQuery(api.pipeline.getLatestRun) || {};
  const recentRuns = useQuery(api.pipeline.listRecentRuns, { limit: 5 }) || [];

  const seedData = useMutation(api.seedData.seed);
  const clearData = useMutation(api.seedData.clearAllData);

  const [isSeeding, setIsSeeding] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #1e3a8a 0%, #7c3aed 25%, #db2777 50%, #dc2626 75%, #ea580c 100%)",
          }}
          animate={{
            backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/40 via-transparent to-black/40" />
        <div className="absolute inset-0 backdrop-blur-3xl" />
      </div>

      {/* Header */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="relative z-10 border-b border-white/10 bg-white/5 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-lg blur-lg opacity-75" />
                <div className="relative bg-white/10 backdrop-blur-xl p-2 rounded-lg border border-white/20">
                  <Train className="h-6 w-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">KMRL-RISE Admin</h1>
                <p className="text-xs text-white/60">
                  Railway Intelligent Scheduling Engine
                </p>

                {latestRun && latestRun.status && (
                  <div className="mt-1 flex items-center gap-2">
                    {latestRun.status === "in_progress" && (
                      <span className="flex items-center gap-1 text-blue-300 text-xs">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        In Progress ·{" "}
                        {new Date(
                          latestRun.checkpoints?.[
                            latestRun.checkpoints?.length - 1
                          ]?.time || latestRun.date
                        ).toLocaleTimeString()}
                      </span>
                    )}
                    {latestRun.status === "completed" && (
                      <span className="flex items-center gap-1 text-green-300 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completed ·{" "}
                        {new Date(latestRun.date).toLocaleDateString()}
                      </span>
                    )}
                    {latestRun.status === "failed" && (
                      <span className="flex items-center gap-1 text-red-300 text-xs">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Failed ·{" "}
                        {new Date(
                          latestRun.checkpoints?.[
                            latestRun.checkpoints?.length - 1
                          ]?.time || latestRun.date
                        ).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/analytics")}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Analytics
              </Button>

              {/* Mock data buttons */}
              <Button
                variant="outline"
                size="sm"
                disabled={isSeeding}
                onClick={async () => {
                  setIsSeeding(true);
                  try {
                    const result = await seedData({});
                    toast.success(
                      result?.message || "Mock data inserted successfully"
                    );
                  } catch (e) {
                    toast.error("Failed to insert mock data");
                  } finally {
                    setIsSeeding(false);
                  }
                }}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                {isSeeding ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Database className="h-4 w-4 mr-2" />
                )}
                {isSeeding ? "Inserting..." : "Insert Mock Data"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowClearConfirm(true)}
                disabled={isClearing}
                className="bg-red-500/10 border-red-500/20 text-red-300 hover:bg-red-500/20"
              >
                {isClearing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                {isClearing ? "Clearing..." : "Remove All Data"}
              </Button>

              <NotificationPanel />
              <div className="text-right">
                <p className="text-sm font-medium text-white">
                  {user.name || user.email}
                </p>
                <p className="text-xs text-white/60">{user.role || "Admin"}</p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => signOut()}
                className="text-white hover:bg-white/10"
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* --- Panels --- */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        <ErrorBoundary>
          <NightlyStatusPanel />
        </ErrorBoundary>

        <ErrorBoundary>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Safe card rendering */}
            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-white/60">
                  Total Fleet
                </CardDescription>
                <CardTitle className="text-3xl">
                  {fleetStats?.totalTrainsets || 0}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>
        </ErrorBoundary>

        {/* Tabs */}
        <ErrorBoundary>
          <Tabs defaultValue="fleet" className="space-y-6">
            <TabsList className="bg-white/10 backdrop-blur-xl border border-white/20">
              <TabsTrigger value="fleet">Fleet Overview</TabsTrigger>
              <TabsTrigger value="alerts">Alerts</TabsTrigger>
              <TabsTrigger value="certificates">Certificates</TabsTrigger>
              <TabsTrigger value="jobcards">Job Cards</TabsTrigger>
            </TabsList>

            <TabsContent value="fleet">
              <FleetOverview />
            </TabsContent>
            <TabsContent value="alerts">
              <AlertsPanel />
            </TabsContent>
            <TabsContent value="certificates">
              <CertificatesPanel />
            </TabsContent>
            <TabsContent value="jobcards">
              <JobCardsPanel />
            </TabsContent>
          </Tabs>
        </ErrorBoundary>
      </div>
    </div>
  );
}
