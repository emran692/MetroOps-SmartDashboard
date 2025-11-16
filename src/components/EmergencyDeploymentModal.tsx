import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Zap } from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";

interface EmergencyDeploymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EmergencyDeploymentModal({
  open,
  onOpenChange,
}: EmergencyDeploymentModalProps) {
  const [failedTrainId, setFailedTrainId] = useState<string>("");
  const [replacementTrainId, setReplacementTrainId] = useState<string>("");
  const [reason, setReason] = useState("");

  const trainsets = useQuery(api.trainsets.list);
  const updateStatus = useMutation(api.trainsets.updateStatus);

  const serviceTrains =
    trainsets?.filter((t) => t.currentStatus === "service") || [];
  const standbyTrains =
    trainsets?.filter((t) => t.currentStatus === "standby") || [];

  const handleDeploy = async () => {
    if (!failedTrainId || !replacementTrainId || !reason) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      // Move failed train to IBL
      await updateStatus({
        id: failedTrainId as Id<"trainsets">,
        status: "ibl",
        notes: `Emergency withdrawal: ${reason}`,
      });

      // Deploy standby train to service
      await updateStatus({
        id: replacementTrainId as Id<"trainsets">,
        status: "service",
        notes: `Emergency deployment replacing failed train`,
      });

      toast.success("Emergency deployment completed successfully");
      onOpenChange(false);
      setFailedTrainId("");
      setReplacementTrainId("");
      setReason("");
    } catch (error) {
      toast.error(
        `Deployment failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-white/20 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <AlertTriangle className="h-6 w-6 text-red-400" />
            Emergency Train Deployment
          </DialogTitle>
          <DialogDescription className="text-white/60">
            Deploy a standby train to replace a failed service train
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Failed Train Selection */}
          <div className="space-y-2">
            <Label htmlFor="failed-train">
              Failed Train (Currently in Service)
            </Label>
            <Select value={failedTrainId} onValueChange={setFailedTrainId}>
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Select failed train..." />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/20 text-white">
                {serviceTrains.map((train) => (
                  <SelectItem key={train._id} value={train._id}>
                    Train {train.trainsetNumber} -{" "}
                    {train.totalMileage.toLocaleString()} km
                    {train.criticalJobCards > 0 && (
                      <Badge className="ml-2 bg-red-500/20 text-red-300 border-red-500/30">
                        {train.criticalJobCards} Critical Jobs
                      </Badge>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Replacement Train Selection */}
          <div className="space-y-2">
            <Label htmlFor="replacement-train">
              Replacement Train (From Standby)
            </Label>
            <Select
              value={replacementTrainId}
              onValueChange={setReplacementTrainId}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue placeholder="Select replacement train..." />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/20 text-white">
                {standbyTrains.map((train) => (
                  <SelectItem key={train._id} value={train._id}>
                    Train {train.trainsetNumber} -{" "}
                    {train.totalMileage.toLocaleString()} km
                    {train.isOperational ? (
                      <Badge className="ml-2 bg-green-500/20 text-green-300 border-green-500/30">
                        Ready
                      </Badge>
                    ) : (
                      <Badge className="ml-2 bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                        Check Status
                      </Badge>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Failure Reason / Emergency Details</Label>
            <Textarea
              id="reason"
              placeholder="Describe the failure (e.g., door malfunction at Edappally station, motor overheating, etc.)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="bg-white/10 border-white/20 text-white min-h-24"
              rows={4}
            />
          </div>

          {/* Warning */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5" />
              <div className="text-sm text-red-200">
                <div className="font-semibold mb-1">Emergency Action</div>
                <div>
                  This will immediately withdraw the failed train from service
                  and deploy the replacement. Ensure depot and maintenance teams
                  are notified.
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            Cancel
          </Button>
          <Button
            onClick={handleDeploy}
            className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/30"
            disabled={!failedTrainId || !replacementTrainId || !reason}
          >
            <Zap className="h-4 w-4 mr-2" />
            Deploy Now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
