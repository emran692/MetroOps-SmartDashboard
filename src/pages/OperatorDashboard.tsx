import { api } from "@/convex/React";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@/convex/React";

import { useNavigate } from "react-router";
import React, { useEffect } from "react";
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

// Add: Local ErrorBoundary and friendly error UI
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  {
    hasError: boolean;
    error?: Error;
    instanceKey: number;
    showDetails: boolean;
  }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      error: undefined,
      instanceKey: 0,
      showDetails: false,
    };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error, instanceKey: 0, showDetails: false };
  }
  componentDidCatch() {
    // No-op: Could log to backend if needed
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
                  We couldn't load this section
                </div>
                <div className="text-sm text-white/70">
                  Please try again. If the issue persists, contact support.
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    onClick={() =>
                      this.setState((s) => ({
                        hasError: false,
                        error: undefined,
                        instanceKey: s.instanceKey + 1,
                        showDetails: false,
                      }))
                    }
                  >
                    Retry
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-white/70 hover:bg-white/10"
                    onClick={() =>
                      this.setState((s) => ({ showDetails: !s.showDetails }))
                    }
                  >
                    {this.state.showDetails ? "Hide details" : "Show details"}
                  </Button>
                </div>
                {this.state.showDetails && this.state.error?.message && (
                  <div className="mt-2 text-xs text-white/60">
                    Details: {this.state.error.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }
    return <div key={this.state.instanceKey}>{this.props.children}</div>;
  }
}

export default function OperatorDashboard() {
  const { isLoading, isAuthenticated, user, signOut } = useAuth();
  const navigate = useNavigate();
  const fleetStats = useQuery(api.trainsets.getFleetStats);
  const latestRun = useQuery(api.pipeline.getLatestRun);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isLoading, isAuthenticated, navigate]);

  if (isLoading || !user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900"
        aria-live="polite"
        role="status"
      >
        <div className="text-white">Loading your dashboard…</div>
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
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear",
          }}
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
                <h1 className="text-xl font-bold text-white">
                  KMRL-RISE Dashboard
                </h1>
                <p className="text-xs text-white/60">
                  Railway Intelligent Scheduling Engine
                </p>
                {latestRun && (
                  <div className="mt-1 flex items-center gap-2">
                    {latestRun.status === "in_progress" && (
                      <span className="flex items-center gap-1 text-blue-300 text-xs">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        In Progress ·{" "}
                        {new Date(
                          latestRun.checkpoints?.[
                            latestRun.checkpoints.length - 1
                          ]?.time || latestRun.date,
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
                            latestRun.checkpoints.length - 1
                          ]?.time || latestRun.date,
                        ).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <NotificationPanel />
              <div className="text-right">
                <p className="text-sm font-medium text-white">
                  {user.name || user.email}
                </p>
                <p className="text-xs text-white/60">
                  {user.role || "Operator"}
                </p>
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

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        {/* Nightly Status Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <ErrorBoundary>
            <NightlyStatusPanel />
          </ErrorBoundary>
        </motion.div>

        {/* Stats Cards */}
        <ErrorBoundary>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
          >
            <Card
              className="bg-white/10 backdrop-blur-xl border-white/20 text-white cursor-pointer hover:bg-white/15 transition-all"
              onClick={() => {
                const tabsList = document.querySelector('[role="tablist"]');
                const fleetTab = tabsList?.querySelector(
                  '[value="fleet"]',
                ) as HTMLElement;
                fleetTab?.click();
              }}
            >
              <CardHeader className="pb-3">
                <CardDescription className="text-white/60">
                  Total Fleet
                </CardDescription>
                <CardTitle className="text-3xl">
                  {fleetStats?.totalTrainsets || 0}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2 text-sm">
                  <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                    {fleetStats?.serviceCount || 0} Service
                  </Badge>
                  <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                    {fleetStats?.standbyCount || 0} Standby
                  </Badge>
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                    {fleetStats?.iblCount || 0} IBL
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card
              className="bg-white/10 backdrop-blur-xl border-white/20 text-white cursor-pointer hover:bg-white/15 transition-all"
              onClick={() => {
                const tabsList = document.querySelector('[role="tablist"]');
                const alertsTab = tabsList?.querySelector(
                  '[value="alerts"]',
                ) as HTMLElement;
                alertsTab?.click();
              }}
            >
              <CardHeader className="pb-3">
                <CardDescription className="text-white/60">
                  Critical Alerts
                </CardDescription>
                <CardTitle className="text-3xl text-red-300">
                  {fleetStats?.criticalAlerts || 0}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <AlertTriangle className="h-4 w-4" />
                  {fleetStats?.totalAlerts || 0} total alerts
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-white/60">
                  Avg Mileage
                </CardDescription>
                <CardTitle className="text-3xl">
                  {fleetStats?.avgMileage?.toLocaleString() || 0}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <TrendingUp className="h-4 w-4" />
                  km per trainset
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-white/60">
                  Decision Window
                </CardDescription>
                <CardTitle className="text-3xl">21:00</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <Clock className="h-4 w-4" />
                  Nightly allocation
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </ErrorBoundary>

        {/* Tabs */}
        <ErrorBoundary>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Tabs defaultValue="fleet" className="space-y-6">
              <TabsList className="bg-white/10 backdrop-blur-xl border border-white/20">
                <TabsTrigger
                  value="fleet"
                  className="data-[state=active]:bg-white/20"
                >
                  Fleet Overview
                </TabsTrigger>
                <TabsTrigger
                  value="alerts"
                  className="data-[state=active]:bg-white/20"
                >
                  Alerts
                </TabsTrigger>
                <TabsTrigger
                  value="certificates"
                  className="data-[state=active]:bg-white/20"
                >
                  Certificates
                </TabsTrigger>
                <TabsTrigger
                  value="jobcards"
                  className="data-[state=active]:bg-white/20"
                >
                  Job Cards
                </TabsTrigger>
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
          </motion.div>
        </ErrorBoundary>
      </div>
    </div>
  );
}
