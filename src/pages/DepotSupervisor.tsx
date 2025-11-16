import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import { useEffect, useState } from "react";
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
import {
  Map,
  Play,
  StopCircle,
  FlagTriangleRight,
  AlertTriangle,
  ClipboardList,
} from "lucide-react";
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
import { Id } from "@/convex/_generated/dataModel";

export default function DepotSupervisor() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "member").toLowerCase();
  const isAllowed =
    role === "depot" || role === "admin" || role === "superadmin";

  // Get today's plan
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const plan = useQuery(api.pipeline.getPlanForDate, {
    date: todayMidnight.getTime(),
  });

  // Mutations
  const startStepMutation = useMutation(api.pipeline.startStep);
  const completeStepMutation = useMutation(api.pipeline.completeStep);
  const reportIssueMutation = useMutation(api.pipeline.reportIssue);
  const signOffPlanMutation = useMutation(api.pipeline.signOffPlan);

  // Dialog states
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [showSignOffDialog, setShowSignOffDialog] = useState(false);
  const [selectedStepId, setSelectedStepId] =
    useState<Id<"shuntingSteps"> | null>(null);
  const [issueType, setIssueType] = useState("");
  const [issueNote, setIssueNote] = useState("");
  const [signOffPin, setSignOffPin] = useState("");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isAllowed, navigate]);

  const handleStartStep = async (stepId: Id<"shuntingSteps">) => {
    try {
      await startStepMutation({ stepId });
      toast.success("Step started");
    } catch (error) {
      toast.error(
        `Failed to start step: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleCompleteStep = async (stepId: Id<"shuntingSteps">) => {
    try {
      await completeStepMutation({ stepId });
      toast.success("Step completed");
    } catch (error) {
      toast.error(
        `Failed to complete step: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleReportIssue = async () => {
    if (!selectedStepId || !issueType || !issueNote) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await reportIssueMutation({
        stepId: selectedStepId,
        issueType,
        note: issueNote,
      });
      toast.success("Issue reported and OCC notified");
      setShowIssueDialog(false);
      setSelectedStepId(null);
      setIssueType("");
      setIssueNote("");
    } catch (error) {
      toast.error(
        `Failed to report issue: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleSignOff = async () => {
    if (!plan || !signOffPin || signOffPin.length < 4) {
      toast.error("Please enter a valid PIN (at least 4 digits)");
      return;
    }

    try {
      await signOffPlanMutation({ planId: plan._id, pin: signOffPin });
      toast.success("Shunting plan signed off successfully");
      setShowSignOffDialog(false);
      setSignOffPin("");
    } catch (error) {
      toast.error(
        `Failed to sign off: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const pendingSteps = plan?.steps?.filter((s) => s.status === "pending") || [];
  const inProgressSteps =
    plan?.steps?.filter((s) => s.status === "in_progress") || [];
  const completedSteps = plan?.steps?.filter((s) => s.status === "done") || [];
  const issueSteps = plan?.steps?.filter((s) => s.status === "issue") || [];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #0ea5e9 0%, #7c3aed 40%, #db2777 70%, #ea580c 100%)",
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
            <h1 className="text-xl font-bold text-white">Depot Supervisor</h1>
            <p className="text-xs text-white/60">Shunting plan execution</p>
          </div>
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
            {user.name || user.email}
          </Badge>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 pb-28 space-y-8">
        {!plan ? (
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardContent className="py-8 text-center text-white/70">
              No shunting plan available for today. Waiting for OCC approval.
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" /> Shunting Plan Status
                </CardTitle>
                <CardDescription className="text-white/60">
                  {new Date(plan.date).toLocaleDateString()} -{" "}
                  {plan.steps?.length || 0} steps
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-2xl font-bold text-white">
                      {pendingSteps.length}
                    </div>
                    <div className="text-xs text-white/60">Pending</div>
                  </div>
                  <div className="bg-blue-500/20 rounded-lg p-3">
                    <div className="text-2xl font-bold text-blue-300">
                      {inProgressSteps.length}
                    </div>
                    <div className="text-xs text-white/60">In Progress</div>
                  </div>
                  <div className="bg-emerald-500/20 rounded-lg p-3">
                    <div className="text-2xl font-bold text-emerald-300">
                      {completedSteps.length}
                    </div>
                    <div className="text-xs text-white/60">Completed</div>
                  </div>
                  <div className="bg-red-500/20 rounded-lg p-3">
                    <div className="text-2xl font-bold text-red-300">
                      {issueSteps.length}
                    </div>
                    <div className="text-xs text-white/60">Issues</div>
                  </div>
                </div>
                <Badge
                  className={
                    plan.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                      : plan.status === "pending"
                        ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                        : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                  }
                >
                  Plan Status: {plan.status.toUpperCase()}
                </Badge>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle>Shunting Steps</CardTitle>
                <CardDescription className="text-white/60">
                  Execute in order
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white/80">#</TableHead>
                      <TableHead className="text-white/80">Train</TableHead>
                      <TableHead className="text-white/80">From → To</TableHead>
                      <TableHead className="text-white/80">Distance</TableHead>
                      <TableHead className="text-white/80">Status</TableHead>
                      <TableHead className="text-white/80">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {plan.steps?.map((step) => (
                      <TableRow key={step._id} className="border-white/10">
                        <TableCell className="text-white">
                          {step.order}
                        </TableCell>
                        <TableCell className="text-white font-medium">
                          {step.trainsetNumber}
                        </TableCell>
                        <TableCell className="text-white/70 text-sm">
                          {step.from} → {step.to}
                        </TableCell>
                        <TableCell className="text-white/70">
                          {step.distance}m
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              step.status === "done"
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                : step.status === "in_progress"
                                  ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                                  : step.status === "issue"
                                    ? "bg-red-500/20 text-red-300 border-red-500/30"
                                    : "bg-gray-500/20 text-gray-300 border-gray-500/30"
                            }
                          >
                            {step.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {step.status === "pending" && (
                              <Button
                                size="sm"
                                onClick={() => handleStartStep(step._id)}
                                className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border-blue-500/30"
                              >
                                <Play className="h-3 w-3 mr-1" /> Start
                              </Button>
                            )}
                            {step.status === "in_progress" && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleCompleteStep(step._id)}
                                  className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
                                >
                                  <StopCircle className="h-3 w-3 mr-1" /> Done
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedStepId(step._id);
                                    setShowIssueDialog(true);
                                  }}
                                  className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/30"
                                >
                                  <AlertTriangle className="h-3 w-3 mr-1" />{" "}
                                  Issue
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {plan && plan.status !== "completed" && (
        <div className="fixed bottom-0 inset-x-0 z-20">
          <div className="bg-white/10 backdrop-blur-xl border-t border-white/20">
            <div className="max-w-7xl mx-auto px-6 py-3">
              <Button
                size="lg"
                onClick={() => setShowSignOffDialog(true)}
                className="w-full bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border-blue-500/30"
                disabled={completedSteps.length !== plan.steps?.length}
              >
                <FlagTriangleRight className="h-4 w-4 mr-2" /> Sign Off Plan
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Issue Report Dialog */}
      <Dialog open={showIssueDialog} onOpenChange={setShowIssueDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Report Shunting Issue</DialogTitle>
            <DialogDescription className="text-white/60">
              This will notify OCC and pause the step until resolved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="issueType">Issue Type</Label>
              <Input
                id="issueType"
                placeholder="e.g., Track obstruction, Equipment failure"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="issueNote">Details</Label>
              <Textarea
                id="issueNote"
                placeholder="Describe the issue..."
                value={issueNote}
                onChange={(e) => setIssueNote(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowIssueDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReportIssue}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/30"
            >
              Report Issue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign Off Dialog */}
      <Dialog open={showSignOffDialog} onOpenChange={setShowSignOffDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Sign Off Shunting Plan</DialogTitle>
            <DialogDescription className="text-white/60">
              Confirm all steps are complete and sign off with your PIN.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="signOffPin">Your PIN</Label>
              <Input
                id="signOffPin"
                type="password"
                placeholder="Enter 4-digit PIN"
                value={signOffPin}
                onChange={(e) => setSignOffPin(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                maxLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowSignOffDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSignOff}
              className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border-blue-500/30"
            >
              Confirm Sign Off
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
