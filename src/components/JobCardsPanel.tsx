import { useQuery, useMutation } from "@/convex/React";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wrench,
  RefreshCw,
  Plus,
  Loader2,
  Edit,
  CheckCircle,
  UserPlus,
  Trash2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion } from "framer-motion";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";

export default function JobCardsPanel() {
  const [refreshKey, setRefreshKey] = useState(0);
  const jobCards = useQuery(api.jobCards.list, { status: "open" }) as
    | Array<{
        _id: string;
        trainsetId: string;
        jobCardNumber: string;
        priority: string;
        description: string;
        status: string;
        createdDate: number;
        estimatedCompletionDate?: number;
        assignedTo?: string;
        trainsetNumber?: string;
      }>
    | undefined;

  const trainsets = useQuery(api.trainsets.list);
  const createJobCard = useMutation(api.jobCards.create);
  const updateStatus = useMutation(api.jobCards.updateStatus);
  const reassign = useMutation(api.jobCards.reassign);
  const complete = useMutation(api.jobCards.complete);
  const removeJobCard = useMutation(api.jobCards.remove);

  // Add Job Card Dialog State
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    trainsetId: "" as Id<"trainsets"> | "",
    jobCardNumber: "",
    priority: "minor" as "critical" | "major" | "minor",
    description: "",
    estimatedCompletionDate: "",
    assignedTo: "",
  });

  // Edit/Action Dialogs
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [showReassignDialog, setShowReassignDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [selectedJobCard, setSelectedJobCard] = useState<any>(null);
  const [newStatus, setNewStatus] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");

  const handleAddJobCard = async () => {
    if (!formData.trainsetId) {
      toast.error("Please select a trainset");
      return;
    }
    if (!formData.jobCardNumber.trim()) {
      toast.error("Job card number is required");
      return;
    }
    if (!formData.description.trim()) {
      toast.error("Description is required");
      return;
    }

    setIsSubmitting(true);
    try {
      await createJobCard({
        trainsetId: formData.trainsetId as Id<"trainsets">,
        jobCardNumber: formData.jobCardNumber,
        priority: formData.priority,
        description: formData.description,
        estimatedCompletionDate: formData.estimatedCompletionDate
          ? new Date(formData.estimatedCompletionDate).getTime()
          : undefined,
        assignedTo: formData.assignedTo || undefined,
      });
      toast.success(`Job card ${formData.jobCardNumber} created successfully`);
      setShowAddDialog(false);
      setFormData({
        trainsetId: "",
        jobCardNumber: "",
        priority: "minor",
        description: "",
        estimatedCompletionDate: "",
        assignedTo: "",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create job card",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedJobCard || !newStatus) return;

    try {
      await updateStatus({
        id: selectedJobCard._id,
        status: newStatus,
        actualCompletionDate:
          newStatus === "completed" ? Date.now() : undefined,
      });
      toast.success("Job card status updated");
      setShowStatusDialog(false);
      setSelectedJobCard(null);
      setNewStatus("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status",
      );
    }
  };

  const handleReassign = async () => {
    if (!selectedJobCard || !newAssignee.trim()) {
      toast.error("Please enter an assignee name");
      return;
    }

    try {
      await reassign({
        id: selectedJobCard._id,
        assignedTo: newAssignee,
      });
      toast.success(`Job card reassigned to ${newAssignee}`);
      setShowReassignDialog(false);
      setSelectedJobCard(null);
      setNewAssignee("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to reassign",
      );
    }
  };

  const handleComplete = async () => {
    if (!selectedJobCard || !completionNotes.trim()) {
      toast.error("Please enter completion notes");
      return;
    }

    try {
      await complete({
        id: selectedJobCard._id,
        completionNotes,
      });
      toast.success("Job card completed successfully");
      setShowCompleteDialog(false);
      setSelectedJobCard(null);
      setCompletionNotes("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to complete job card",
      );
    }
  };

  const handleDelete = async (jobCard: any) => {
    if (
      !confirm(
        `Are you sure you want to delete job card ${jobCard.jobCardNumber}?`,
      )
    )
      return;

    try {
      await removeJobCard({ id: jobCard._id });
      toast.success("Job card deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete job card",
      );
    }
  };

  if (jobCards === undefined) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Wrench className="h-5 w-5" />
              Open Job Cards
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              className="text-white border-white/20 hover:bg-white/10"
              onClick={() => setRefreshKey((k) => k + 1)}
            >
              <RefreshCw className="h-4 w-4 mr-1" /> Retry
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-16 w-full bg-white/10" />
            <Skeleton className="h-16 w-full bg-white/10" />
            <Skeleton className="h-16 w-full bg-white/10" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-red-500/20 text-red-300 border-red-500/30";
      case "major":
        return "bg-orange-500/20 text-orange-300 border-orange-500/30";
      case "minor":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "in_progress":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      case "completed":
        return "bg-green-500/20 text-green-300 border-green-500/30";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  return (
    <div key={refreshKey}>
      <Card className="bg-white/10 backdrop-blur-xl border-white/20">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Open Job Cards ({jobCards.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="bg-blue-500/20 border-blue-500/30 text-blue-300 hover:bg-blue-500/30"
            >
              <Plus className="h-4 w-4 mr-1" /> Add Job Card
            </Button>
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
          <div className="space-y-4">
            {jobCards.length === 0 ? (
              <div className="text-center py-12">
                <Wrench className="h-12 w-12 text-green-400 mx-auto mb-4" />
                <p className="text-white/70">No open job cards</p>
              </div>
            ) : (
              jobCards.map((jc, index) => (
                <motion.div
                  key={jc._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-white/10 text-white border-white/20">
                          {jc.trainsetNumber}
                        </Badge>
                        <Badge className={getPriorityColor(jc.priority)}>
                          {jc.priority.toUpperCase()}
                        </Badge>
                        <Badge className={getStatusColor(jc.status)}>
                          {jc.status.replace(/_/g, " ").toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-white font-medium mb-1">
                        Job Card #{jc.jobCardNumber}
                      </p>
                      <p className="text-white/70 text-sm mb-2">
                        {jc.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-white/60">
                        <span>
                          Created:{" "}
                          {new Date(jc.createdDate).toLocaleDateString()}
                        </span>
                        {jc.assignedTo && (
                          <span>Assigned: {jc.assignedTo}</span>
                        )}
                        {jc.estimatedCompletionDate && (
                          <span>
                            ETA:{" "}
                            {new Date(
                              jc.estimatedCompletionDate,
                            ).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedJobCard(jc);
                          setNewStatus(jc.status);
                          setShowStatusDialog(true);
                        }}
                        className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Status
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedJobCard(jc);
                          setNewAssignee(jc.assignedTo || "");
                          setShowReassignDialog(true);
                        }}
                        className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        Reassign
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedJobCard(jc);
                          setCompletionNotes("");
                          setShowCompleteDialog(true);
                        }}
                        className="bg-green-500/20 text-green-300 border-green-500/30 hover:bg-green-500/30"
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Complete
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(jc)}
                        className="bg-red-500/10 text-red-300 border-red-500/30 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Job Card Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Job Card</DialogTitle>
            <DialogDescription className="text-white/60">
              Create a maintenance job card for a trainset.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="trainset">Trainset *</Label>
              <Select
                value={formData.trainsetId}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    trainsetId: value as Id<"trainsets">,
                  })
                }
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue placeholder="Select trainset" />
                </SelectTrigger>
                <SelectContent>
                  {trainsets?.map((ts) => (
                    <SelectItem key={ts._id} value={ts._id}>
                      {ts.trainsetNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="jobCardNumber">Job Card Number *</Label>
              <Input
                id="jobCardNumber"
                placeholder="e.g., JC-2024-001"
                value={formData.jobCardNumber}
                onChange={(e) =>
                  setFormData({ ...formData, jobCardNumber: e.target.value })
                }
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    priority: value as "critical" | "major" | "minor",
                  })
                }
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="major">Major</SelectItem>
                  <SelectItem value="minor">Minor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the maintenance work required..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="bg-white/5 border-white/20 text-white min-h-[100px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="estimatedDate">Estimated Completion Date</Label>
                <Input
                  id="estimatedDate"
                  type="date"
                  value={formData.estimatedCompletionDate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      estimatedCompletionDate: e.target.value,
                    })
                  }
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="assignedTo">Assigned To</Label>
                <Input
                  id="assignedTo"
                  placeholder="Engineer name"
                  value={formData.assignedTo}
                  onChange={(e) =>
                    setFormData({ ...formData, assignedTo: e.target.value })
                  }
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAddDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddJobCard}
              disabled={isSubmitting}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Create Job Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Update Job Card Status</DialogTitle>
          </DialogHeader>
          {selectedJobCard && (
            <div className="space-y-4">
              <p className="text-sm text-white/70">
                Job Card:{" "}
                <span className="font-medium text-white">
                  #{selectedJobCard.jobCardNumber}
                </span>
              </p>
              <div className="space-y-2">
                <Label>New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowStatusDialog(false)}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateStatus}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  Update Status
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reassign Dialog */}
      <Dialog open={showReassignDialog} onOpenChange={setShowReassignDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Reassign Job Card</DialogTitle>
          </DialogHeader>
          {selectedJobCard && (
            <div className="space-y-4">
              <p className="text-sm text-white/70">
                Job Card:{" "}
                <span className="font-medium text-white">
                  #{selectedJobCard.jobCardNumber}
                </span>
              </p>
              <div className="space-y-2">
                <Label>Assign To</Label>
                <Input
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  placeholder="Engineer name"
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowReassignDialog(false)}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleReassign}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  Reassign
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Complete Dialog */}
      <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Complete Job Card</DialogTitle>
          </DialogHeader>
          {selectedJobCard && (
            <div className="space-y-4">
              <p className="text-sm text-white/70">
                Job Card:{" "}
                <span className="font-medium text-white">
                  #{selectedJobCard.jobCardNumber}
                </span>
              </p>
              <div className="space-y-2">
                <Label>Completion Notes *</Label>
                <Textarea
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Describe the work completed, any issues found, and recommendations..."
                  className="bg-white/5 border-white/20 text-white min-h-[120px]"
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowCompleteDialog(false)}
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleComplete}
                  className="bg-green-500 hover:bg-green-600 text-white"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete Job Card
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
