import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import NightlyStatusPanel from "@/components/NightlyStatusPanel";
import {
  CheckCircle2,
  History,
  LineChart,
  Play,
  Shield,
  Zap,
} from "lucide-react";
import { AlertCircle } from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TrainProfileModal from "@/components/TrainProfileModal";
import EmergencyDeploymentModal from "@/components/EmergencyDeploymentModal";
import NotificationPanel from "@/components/NotificationPanel";
import { Id } from "@/convex/_generated/dataModel";

// Add: Local ErrorBoundary and friendly error UI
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

export default function OCCDashboard() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const role = (user?.role || "member").toLowerCase();
  const isOccOrAdmin = role === "occ" || role === "admin";

  // State for approval dialog
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [approvalPin, setApprovalPin] = useState("");
  const [approvalComment, setApprovalComment] = useState("");

  // State for decisions view
  const [showDecisionsDialog, setShowDecisionsDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(Date.now());

  // Add new state for modals
  const [selectedTrainId, setSelectedTrainId] =
    useState<Id<"trainsets"> | null>(null);
  const [showTrainProfile, setShowTrainProfile] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  // Mutations
  const approveAll = useMutation(api.pipeline.approveAllForDate);
  const overrideDecision = useMutation(api.pipeline.overrideDecision);

  // Queries
  const recentRuns = useQuery(api.pipeline.listRecentRuns, { limit: 5 });
  const latestRun = useQuery(api.pipeline.getLatestRun);
  const decisions = useQuery(
    api.pipeline.listDecisionsByDate,
    showDecisionsDialog ? { date: selectedDate } : "skip",
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isOccOrAdmin) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isOccOrAdmin, navigate]);

  const handleApproveAll = async () => {
    if (!approvalPin || approvalPin.length < 4) {
      toast.error("Please enter a valid PIN (at least 4 digits)");
      return;
    }

    try {
      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);

      await approveAll({
        date: todayMidnight.getTime(),
        pin: approvalPin,
        comment: approvalComment || undefined,
      });

      toast.success("All decisions approved successfully");
      setShowApprovalDialog(false);
      setApprovalPin("");
      setApprovalComment("");
    } catch (error) {
      toast.error(
        `Failed to approve: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleViewDetails = () => {
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    setSelectedDate(todayMidnight.getTime());
    setShowDecisionsDialog(true);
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
              "linear-gradient(135deg, #1e3a8a 0%, #7c3aed 25%, #db2777 50%, #dc2626 75%, #ea580c 100%)",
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
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">
                OCC Officer Console
              </h1>
              <p className="text-xs text-white/60">Review, What-If, Approve</p>
            </div>
            <div className="flex items-center gap-3">
              <NotificationPanel />
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                {user.name || user.email}
              </Badge>
            </div>
          </div>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-8">
        <ErrorBoundary>
          <NightlyStatusPanel />
        </ErrorBoundary>

        <ErrorBoundary>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-6 md:grid-cols-3"
          >
            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" /> Quick Actions
                </CardTitle>
                <CardDescription className="text-white/60">
                  Approve, review, simulate
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button
                  className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
                  disabled={!isOccOrAdmin}
                  onClick={() => setShowApprovalDialog(true)}
                  title={
                    isOccOrAdmin
                      ? ""
                      : "Only OCC or Admin can perform this action"
                  }
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Approve All
                </Button>
                <Button
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  onClick={handleViewDetails}
                >
                  <History className="h-4 w-4 mr-2" /> Review Details
                </Button>
                <Button className="bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-300 border-fuchsia-500/30">
                  <Zap className="h-4 w-4 mr-2" /> Run What-If
                </Button>
                <Button
                  className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/30"
                  disabled={!isOccOrAdmin}
                  onClick={() => setShowEmergencyModal(true)}
                  title={
                    isOccOrAdmin
                      ? "Emergency train deployment"
                      : "Only OCC or Admin can perform this action"
                  }
                >
                  <Play className="h-4 w-4 mr-2" /> Emergency Deploy
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" /> Recent Nightly Runs
                </CardTitle>
                <CardDescription className="text-white/60">
                  Last 5 runs with status and metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!recentRuns ? (
                  <div className="text-white/70 text-sm">Loading…</div>
                ) : recentRuns.length === 0 ? (
                  <div className="text-white/70 text-sm">No runs yet.</div>
                ) : (
                  <div className="grid gap-3">
                    {recentRuns.map((run) => (
                      <div
                        key={run._id}
                        className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg p-3"
                      >
                        <div className="text-sm">
                          <div className="text-white">
                            {new Date(run.date).toLocaleDateString()}
                          </div>
                          <div className="text-white/60">
                            {run.summary || "—"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={
                              run.status === "completed"
                                ? "bg-green-500/20 text-green-300 border-green-500/30"
                                : run.status === "in_progress"
                                  ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                                  : run.status === "failed"
                                    ? "bg-red-500/20 text-red-300 border-red-500/30"
                                    : "bg-gray-500/20 text-gray-300 border-gray-500/30"
                            }
                          >
                            {run.status}
                          </Badge>
                          {run.metrics && (
                            <div className="text-xs text-white/70">
                              Svc {run.metrics.selectedService || 0} · SB{" "}
                              {run.metrics.selectedStandby || 0} · IBL{" "}
                              {run.metrics.hardBlocked || 0}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle>Permissions</CardTitle>
                <CardDescription className="text-white/60">
                  What you can do
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-white/80 space-y-1">
                <div>✅ Approve recommendations</div>
                <div>✅ Override with reason</div>
                <div>✅ Run what-if scenarios</div>
                <div>✅ View explainability & logs</div>
                <div>❌ Change SOP rules</div>
                <div>❌ Modify ML models</div>
              </CardContent>
            </Card>
          </motion.div>
        </ErrorBoundary>
      </div>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Approve All Decisions</DialogTitle>
            <DialogDescription className="text-white/60">
              You are about to approve all trainset allocations for today. This
              action will notify depot supervisors and trigger the shunting
              plan.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pin">Your PIN</Label>
              <Input
                id="pin"
                type="password"
                placeholder="Enter 4-digit PIN"
                value={approvalPin}
                onChange={(e) => setApprovalPin(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                maxLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="comment">Comment (Optional)</Label>
              <Textarea
                id="comment"
                placeholder="Add any notes about this approval..."
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowApprovalDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleApproveAll}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
            >
              Confirm Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Decisions Review Dialog */}
      <Dialog open={showDecisionsDialog} onOpenChange={setShowDecisionsDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Today's Allocation Decisions</DialogTitle>
            <DialogDescription className="text-white/60">
              Review all trainset allocations for{" "}
              {new Date(selectedDate).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {!decisions ? (
              <div className="text-white/70 text-sm">Loading decisions...</div>
            ) : decisions.length === 0 ? (
              <div className="text-white/70 text-sm">
                No decisions found for this date.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-white/80">Train</TableHead>
                    <TableHead className="text-white/80">Status</TableHead>
                    <TableHead className="text-white/80">Reasoning</TableHead>
                    <TableHead className="text-white/80">Approved</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {decisions.map((decision) => (
                    <TableRow key={decision._id} className="border-white/10">
                      <TableCell className="text-white">
                        {decision.trainsetNumber}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            decision.allocatedStatus === "service"
                              ? "bg-green-500/20 text-green-300 border-green-500/30"
                              : decision.allocatedStatus === "standby"
                                ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                                : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                          }
                        >
                          {decision.allocatedStatus.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-white/70 text-sm max-w-md truncate">
                        {decision.reasoning}
                      </TableCell>
                      <TableCell>
                        {decision.approved ? (
                          <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                            ✓ Approved
                          </Badge>
                        ) : (
                          <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDecisionsDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add new modals */}
      <TrainProfileModal
        trainsetId={selectedTrainId}
        open={showTrainProfile}
        onOpenChange={setShowTrainProfile}
      />

      <EmergencyDeploymentModal
        open={showEmergencyModal}
        onOpenChange={setShowEmergencyModal}
      />
    </div>
  );
}
