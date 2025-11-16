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
  Sparkles,
  CheckCircle2,
  Timer,
  Users,
  AlertTriangle,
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CleaningSupervisor() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "member").toLowerCase();
  const isAllowed =
    role === "cleaning" || role === "admin" || role === "superadmin";

  // Get today's date at midnight
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const todayTimestamp = todayMidnight.getTime();

  // Queries
  const todaySchedules = useQuery(api.pipeline.listCleaningSchedules, {
    date: todayTimestamp,
  });
  const capacity = useQuery(api.cleaning.getDetailedCapacity, {
    date: todayTimestamp,
  });
  const crews = useQuery(api.cleaning.listCrew, {});
  const availableBays = useQuery(api.cleaning.getAvailableBays, {
    date: todayTimestamp,
  });

  // Mutations
  const startCleaningMutation = useMutation(api.pipeline.startCleaning);
  const completeCleaningMutation = useMutation(api.pipeline.completeCleaning);
  const reportIssueMutation = useMutation(api.pipeline.reportCleaningIssue);
  const assignCrewMutation = useMutation(api.cleaning.assignCrewToTask);
  const reassignTaskMutation = useMutation(api.cleaning.reassignTask);
  const rescheduleTaskMutation = useMutation(api.cleaning.rescheduleTask);
  const cancelTaskMutation = useMutation(api.cleaning.cancelTask);

  // Dialog states
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showRescheduleDialog, setShowRescheduleDialog] = useState(false);
  const [selectedSchedule, setSelectedSchedule] =
    useState<Id<"cleaningSchedule"> | null>(null);
  const [issueType, setIssueType] = useState("");
  const [issueNote, setIssueNote] = useState("");
  const [selectedCrew, setSelectedCrew] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [selectedBay, setSelectedBay] = useState("");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isAllowed, navigate]);

  const handleStartCleaning = async (scheduleId: Id<"cleaningSchedule">) => {
    try {
      await startCleaningMutation({ scheduleId });
      toast.success("Cleaning started");
    } catch (error) {
      toast.error(
        `Failed to start cleaning: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleCompleteCleaning = async (scheduleId: Id<"cleaningSchedule">) => {
    try {
      await completeCleaningMutation({ scheduleId });
      toast.success("Cleaning completed");
    } catch (error) {
      toast.error(
        `Failed to complete cleaning: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleOpenIssueDialog = (scheduleId: Id<"cleaningSchedule">) => {
    setSelectedSchedule(scheduleId);
    setIssueType("");
    setIssueNote("");
    setShowIssueDialog(true);
  };

  const handleAssignCrew = async () => {
    if (!selectedSchedule || !selectedCrew) {
      toast.error("Please select a crew");
      return;
    }

    try {
      await assignCrewMutation({
        scheduleId: selectedSchedule,
        crewId: selectedCrew as Id<"cleaningCrew">,
      });
      toast.success("Crew assigned successfully");
      setShowAssignDialog(false);
    } catch (error) {
      toast.error(
        `Failed to assign crew: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleReschedule = async () => {
    if (!selectedSchedule || !rescheduleDate || !rescheduleReason) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      const newDate = new Date(rescheduleDate).getTime();
      await rescheduleTaskMutation({
        scheduleId: selectedSchedule,
        newDate,
        newBay: selectedBay || undefined,
        reason: rescheduleReason,
      });
      toast.success("Task rescheduled successfully");
      setShowRescheduleDialog(false);
    } catch (error) {
      toast.error(
        `Failed to reschedule: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleReportIssue = async () => {
    if (!selectedSchedule || !issueType || !issueNote) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await reportIssueMutation({
        scheduleId: selectedSchedule,
        issueType,
        note: issueNote,
      });
      toast.success("Issue reported to maintenance");
      setShowIssueDialog(false);
    } catch (error) {
      toast.error(
        `Failed to report issue: ${error instanceof Error ? error.message : "Unknown error"}`,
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

  const pendingSchedules =
    todaySchedules?.filter((s) => s.status === "scheduled") || [];
  const inProgressSchedules =
    todaySchedules?.filter((s) => s.status === "in_progress") || [];
  const completedSchedules =
    todaySchedules?.filter((s) => s.status === "completed") || [];
  const availableCrews = crews?.filter((c) => c.status === "available") || [];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #a3e635 0%, #22c55e 40%, #06b6d4 70%, #6366f1 100%)",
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
              Cleaning Supervisor
            </h1>
            <p className="text-xs text-white/60">
              Assignments, capacity, completion
            </p>
          </div>
          <Badge className="bg-lime-500/20 text-lime-300 border-lime-500/30">
            {user.name || user.email}
          </Badge>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Enhanced Stats Grid */}
        <div className="grid gap-6 md:grid-cols-4">
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" /> Tonight's Work
              </CardTitle>
              <CardDescription className="text-white/60">
                {pendingSchedules.length} pending, {inProgressSchedules.length}{" "}
                in progress
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {!todaySchedules ? (
                <div className="text-white/70 text-sm">
                  Loading schedules...
                </div>
              ) : pendingSchedules.length === 0 &&
                inProgressSchedules.length === 0 ? (
                <div className="text-white/70 text-sm">
                  No active cleaning tasks
                </div>
              ) : (
                [...pendingSchedules, ...inProgressSchedules].map(
                  (schedule) => (
                    <div
                      key={schedule._id}
                      className="bg-white/5 border border-white/10 rounded-lg p-3"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="text-sm font-medium text-white">
                            Train {schedule.trainsetNumber}
                          </div>
                          <div className="text-xs text-white/60">
                            {schedule.cleaningType} • {schedule.duration}min
                          </div>
                          {schedule.bayAssignment && (
                            <div className="text-xs text-white/50">
                              Bay: {schedule.bayAssignment}
                            </div>
                          )}
                        </div>
                        <Badge
                          className={
                            schedule.status === "scheduled"
                              ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                              : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                          }
                        >
                          {schedule.status}
                        </Badge>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {schedule.status === "scheduled" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedSchedule(schedule._id);
                                setShowAssignDialog(true);
                              }}
                              className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border-cyan-500/30"
                            >
                              Assign Crew
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleStartCleaning(schedule._id)}
                              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
                            >
                              Start
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedSchedule(schedule._id);
                                setShowRescheduleDialog(true);
                              }}
                              className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/30"
                            >
                              Reschedule
                            </Button>
                          </>
                        )}
                        {schedule.status === "in_progress" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleCompleteCleaning(schedule._id)
                              }
                              className="bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-300 border-fuchsia-500/30"
                            >
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Complete
                            </Button>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleOpenIssueDialog(schedule._id)
                              }
                              className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/30"
                            >
                              <AlertTriangle className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ),
                )
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" /> Crew Status
              </CardTitle>
              <CardDescription className="text-white/60">
                Team availability
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!capacity ? (
                <div className="text-white/70 text-sm">
                  Loading crew data...
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Total Crews:</span>
                    <span className="text-white font-medium">
                      {capacity.crews.total}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Available:</span>
                    <span className="text-emerald-300 font-medium">
                      {capacity.crews.available}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Busy:</span>
                    <span className="text-amber-300 font-medium">
                      {capacity.crews.busy}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Off Duty:</span>
                    <span className="text-white/50 font-medium">
                      {capacity.crews.offDuty}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5" /> Bay Availability
              </CardTitle>
              <CardDescription className="text-white/60">
                Cleaning bay status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!capacity ? (
                <div className="text-white/70 text-sm">Loading bay data...</div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/70">Available Bays:</span>
                    <span className="text-white font-medium">
                      {capacity.bays.available}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Utilization:</span>
                    <span className="text-white font-medium">
                      {capacity.bays.utilizationPercent}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Capacity:</span>
                    <span className="text-white font-medium">
                      {capacity.bays.usedCapacity}/{capacity.bays.totalCapacity}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" /> Completed Today
              </CardTitle>
              <CardDescription className="text-white/60">
                {completedSchedules.length} tasks finished
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {completedSchedules.length === 0 ? (
                <div className="text-white/70 text-sm">
                  No completed tasks yet
                </div>
              ) : (
                completedSchedules.map((schedule) => (
                  <div
                    key={schedule._id}
                    className="bg-white/5 border border-white/10 rounded-lg p-3"
                  >
                    <div className="text-sm font-medium text-white">
                      Train {schedule.trainsetNumber}
                    </div>
                    <div className="text-xs text-white/60">
                      {schedule.cleaningType}
                    </div>
                    {schedule.completedDate && (
                      <div className="text-xs text-white/50">
                        Completed:{" "}
                        {new Date(schedule.completedDate).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <CardHeader>
            <CardTitle>Permissions</CardTitle>
            <CardDescription className="text-white/60">
              Scope of access
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-white/80 grid md:grid-cols-2 gap-2">
            <div>
              <div>✅ View assignments and bay availability</div>
              <div>✅ Mark progress/complete tasks</div>
              <div>✅ Report delays/issues</div>
            </div>
            <div>
              <div>❌ Override bay assignments</div>
              <div>❌ View non-cleaning operational data</div>
              <div>❌ Access ML beyond cleaning times</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assign Crew Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Assign Crew to Task</DialogTitle>
            <DialogDescription className="text-white/60">
              Select an available crew for this cleaning task.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="crew">Available Crews</Label>
              <Select value={selectedCrew} onValueChange={setSelectedCrew}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select a crew" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/20 text-white">
                  {availableCrews.map((crew) => (
                    <SelectItem key={crew._id} value={crew._id}>
                      {crew.name} - {crew.specialization} ({crew.memberCount}{" "}
                      members)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAssignDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssignCrew}
              className="bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border-cyan-500/30"
            >
              Assign Crew
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog
        open={showRescheduleDialog}
        onOpenChange={setShowRescheduleDialog}
      >
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Reschedule Cleaning Task</DialogTitle>
            <DialogDescription className="text-white/60">
              Change the date and bay assignment for this task.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rescheduleDate">New Date</Label>
              <input
                id="rescheduleDate"
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full bg-white/10 border border-white/20 text-white rounded-md px-3 py-2"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bay">Bay Assignment (Optional)</Label>
              <Select value={selectedBay} onValueChange={setSelectedBay}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder="Select a bay" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/20 text-white">
                  {availableBays?.map((bay) => (
                    <SelectItem key={bay._id} value={bay.bayName}>
                      {bay.bayName} ({bay.currentOccupancy}/{bay.capacity})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rescheduleReason">Reason</Label>
              <Textarea
                id="rescheduleReason"
                placeholder="Why is this task being rescheduled?"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRescheduleDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/30"
            >
              Reschedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Issue Dialog */}
      <Dialog open={showIssueDialog} onOpenChange={setShowIssueDialog}>
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Report Cleaning Issue</DialogTitle>
            <DialogDescription className="text-white/60">
              Describe the issue encountered during cleaning.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="issueType">Issue Type</Label>
              <select
                id="issueType"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full bg-white/10 border border-white/20 text-white rounded-md px-3 py-2"
              >
                <option value="">Select issue type</option>
                <option value="Equipment Failure">Equipment Failure</option>
                <option value="Damage Found">Damage Found</option>
                <option value="Insufficient Time">Insufficient Time</option>
                <option value="Safety Concern">Safety Concern</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="issueNote">Details</Label>
              <Textarea
                id="issueNote"
                placeholder="Describe the issue in detail..."
                value={issueNote}
                onChange={(e) => setIssueNote(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={4}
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
              <AlertTriangle className="h-4 w-4 mr-2" /> Report Issue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
