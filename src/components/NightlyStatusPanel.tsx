import { useQuery, useMutation } from "@/convex/React";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  RefreshCw,
  Wifi,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";

export default function NightlyStatusPanel() {
  const [isTriggering, setIsTriggering] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const latestRun = useQuery(api.pipeline.getLatestRun);
  const triggerRun = useMutation(api.pipeline.triggerRunNow);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();

  // Update timestamp whenever data changes
  useEffect(() => {
    if (latestRun !== undefined) {
      setLastUpdate(new Date());
    }
  }, [latestRun]);

  // Determine which tab is active or should be default
  const getActiveTab = () => {
    const path = window.location.pathname;
    if (path.includes("/alerts")) return "alerts";
    if (path.includes("/jobcards")) return "jobcards";
    if (path.includes("/certificates")) return "certificates";
    return "fleet"; // Default to fleet
  };

  // Function to handle navigation to different sections
  const handleTabClick = (value: string) => {
    navigate(`/dashboard/${value}`);
  };

  const handleTriggerRun = async () => {
    setIsTriggering(true);
    try {
      await triggerRun({});
      toast.success("Nightly run triggered successfully");
    } catch (error) {
      toast.error(
        "Failed to trigger run: " +
          (error instanceof Error ? error.message : String(error)),
      );
    } finally {
      setIsTriggering(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case "in_progress":
        return (
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            In Progress
          </Badge>
        );
      case "failed":
        return (
          <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
            <AlertCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">
            Pending
          </Badge>
        );
    }
  };

  const getCompletedSteps = (
    checkpoints: Array<{ label: string; time: number; details?: string }>,
  ) => {
    return checkpoints.map((cp) => cp.label);
  };

  const getRemainingSteps = (
    status: string,
    checkpoints: Array<{ label: string }>,
  ) => {
    if (status === "completed") return ["All steps completed"];
    if (status === "failed") return ["Pipeline failed - see errors"];

    const allSteps = [
      "Data ingestion started",
      "Rules evaluation completed",
      "Optimization completed",
      "Decisions written",
    ];

    const completed = checkpoints.map((cp) => cp.label);
    const remaining = allSteps.filter((step) => !completed.includes(step));

    return remaining.length > 0 ? remaining : ["Finalizing..."];
  };

  // Format time ago
  const getTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 10) return "just now";
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  if (latestRun === undefined) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Nightly Allocation Pipeline
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="flex items-center gap-1 text-xs text-white/60"
              >
                <Wifi className="h-3 w-3" />
                Connecting...
              </motion.div>
            </CardTitle>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  size="sm"
                  disabled
                  className="bg-blue-500/20 text-blue-300 border-blue-500/30"
                >
                  <Loader2 className="h-4 w-4 animate-spin mr-1" /> Run Now
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="text-white border-white/20 hover:bg-white/10"
                onClick={() => setRefreshKey((k) => k + 1)}
              >
                <RefreshCw className="h-4 w-4 mr-1" /> Retry
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-40 bg-white/10" />
            <div className="grid grid-cols-5 gap-2">
              <Skeleton className="h-12 bg-white/10" />
              <Skeleton className="h-12 bg-white/10" />
              <Skeleton className="h-12 bg-white/10" />
              <Skeleton className="h-12 bg-white/10" />
              <Skeleton className="h-12 bg-white/10" />
            </div>
            <Skeleton className="h-16 bg-white/10" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-16 bg-white/10" />
              <Skeleton className="h-16 bg-white/10" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!latestRun) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Nightly Allocation Pipeline
              <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                <Wifi className="h-3 w-3 mr-1" />
                Live
              </Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  size="sm"
                  onClick={handleTriggerRun}
                  disabled={isTriggering}
                  className="bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/30"
                >
                  {isTriggering ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <Play className="h-4 w-4 mr-1" />
                  )}
                  Run Now
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                className="text-white border-white/20 hover:bg-white/10"
                onClick={() => setRefreshKey((k) => k + 1)}
              >
                <RefreshCw className="h-4 w-4 mr-1" /> Retry
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-white/70 text-sm">
              No runs recorded yet.
              {!isAdmin && " Contact an admin to trigger a run."}
            </p>
            <p className="text-white/50 text-xs mt-2">
              Last updated: {getTimeAgo(lastUpdate)}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const completedSteps = getCompletedSteps(latestRun.checkpoints || []);
  const remainingSteps = getRemainingSteps(
    latestRun.status,
    latestRun.checkpoints || [],
  );
  const lastCheckpoint =
    latestRun.checkpoints?.[latestRun.checkpoints.length - 1];

  return (
    <motion.div
      key={refreshKey}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="bg-white/10 backdrop-blur-xl border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Nightly Allocation Pipeline
              {latestRun.status === "in_progress" ? (
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                    <Wifi className="h-3 w-3 mr-1" />
                    Live
                  </Badge>
                </motion.div>
              ) : (
                <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                  <Wifi className="h-3 w-3 mr-1" />
                  Live
                </Badge>
              )}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-white/50">
                Updated {getTimeAgo(lastUpdate)}
              </span>
              <Button
                size="sm"
                variant="outline"
                className="text-white border-white/20 hover:bg-white/10"
                onClick={() => setRefreshKey((k) => k + 1)}
              >
                <RefreshCw className="h-4 w-4 mr-1" /> Retry
              </Button>
              {isAdmin && (
                <Button
                  size="sm"
                  onClick={handleTriggerRun}
                  disabled={isTriggering || latestRun.status === "in_progress"}
                  className="bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/30"
                >
                  {isTriggering ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <Play className="h-4 w-4 mr-1" />
                  )}
                  Run Now
                </Button>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Last Run Info */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/60">Last Run:</span>
            <span className="text-white">
              {new Date(latestRun.date).toLocaleDateString()}
            </span>
          </div>

          {/* Metrics */}
          {latestRun.metrics && (
            <div className="grid grid-cols-5 gap-2">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white/5 rounded-lg p-2 text-center"
              >
                <div className="text-white/60 text-xs">Total</div>
                <div className="text-white font-bold">
                  {latestRun.metrics.totalTrainsets || 0}
                </div>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="bg-green-500/10 rounded-lg p-2 text-center"
              >
                <div className="text-green-300/60 text-xs">Service</div>
                <div className="text-green-300 font-bold">
                  {latestRun.metrics.selectedService || 0}
                </div>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-yellow-500/10 rounded-lg p-2 text-center"
              >
                <div className="text-yellow-300/60 text-xs">Standby</div>
                <div className="text-yellow-300 font-bold">
                  {latestRun.metrics.selectedStandby || 0}
                </div>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-red-500/10 rounded-lg p-2 text-center"
              >
                <div className="text-red-300/60 text-xs">IBL</div>
                <div className="text-red-300 font-bold">
                  {latestRun.metrics.hardBlocked || 0}
                </div>
              </motion.div>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="bg-blue-500/10 rounded-lg p-2 text-center"
              >
                <div className="text-blue-300/60 text-xs">Eligible</div>
                <div className="text-blue-300 font-bold">
                  {latestRun.metrics.serviceEligible || 0}
                </div>
              </motion.div>
            </div>
          )}

          {/* Latest Checkpoint */}
          {lastCheckpoint && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/5 rounded-lg p-3"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5" />
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">
                    {lastCheckpoint.label}
                  </div>
                  {lastCheckpoint.details && (
                    <div className="text-white/60 text-xs mt-1">
                      {lastCheckpoint.details}
                    </div>
                  )}
                  <div className="text-white/40 text-xs mt-1">
                    {new Date(lastCheckpoint.time).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Progress Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-white/60 text-xs mb-2">
                ✅ Completed Steps:
              </div>
              <div className="space-y-1">
                {completedSteps.slice(-3).map((step, idx) => (
                  <div
                    key={idx}
                    className="text-white/80 text-xs flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3 w-3 text-green-400" />
                    {step}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-white/60 text-xs mb-2">⏳ Remaining:</div>
              <div className="space-y-1">
                {remainingSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="text-white/80 text-xs flex items-center gap-1"
                  >
                    {latestRun.status === "failed" ? (
                      <AlertCircle className="h-3 w-3 text-red-400" />
                    ) : (
                      <Clock className="h-3 w-3 text-blue-400" />
                    )}
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Errors */}
          {latestRun.errors && latestRun.errors.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <div className="text-red-300 text-sm font-medium mb-1">
                Errors:
              </div>
              {latestRun.errors.map((error, idx) => (
                <div key={idx} className="text-red-300/80 text-xs">
                  {error}
                </div>
              ))}
            </div>
          )}

          {/* Summary */}
          {latestRun.summary && (
            <div className="text-white/70 text-sm italic">
              {latestRun.summary}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
