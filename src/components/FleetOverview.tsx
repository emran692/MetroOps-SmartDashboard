import { useQuery, useMutation } from "@/convex/React";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Train,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Wifi,
  Plus,
  Loader2,
  Edit,
  Trash2,
} from "lucide-react";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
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
import { toast } from "sonner";

export default function FleetOverview() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const trainsets = useQuery(api.trainsets.list);
  const createTrainset = useMutation(api.trainsets.create);
  const updateTrainset = useMutation(api.trainsets.updateStatus);

  // Add Trainset Dialog State
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    trainsetNumber: "",
    currentStatus: "standby" as "service" | "standby" | "ibl",
    totalMileage: 0,
    brandingCampaign: "",
    brandingTargetHours: 0,
  });

  // Edit Trainset Dialog State
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedTrainset, setSelectedTrainset] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    currentStatus: "standby" as "service" | "standby" | "ibl",
    bayPosition: "",
    notes: "",
  });

  // Update timestamp whenever data changes
  useEffect(() => {
    if (trainsets !== undefined) {
      setLastUpdate(new Date());
    }
  }, [trainsets]);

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

  const handleEditClick = (trainset: any) => {
    setSelectedTrainset(trainset);
    setEditFormData({
      currentStatus: trainset.currentStatus,
      bayPosition: trainset.bayPosition || "",
      notes: trainset.notes || "",
    });
    setShowEditDialog(true);
  };

  const handleEditSubmit = async () => {
    if (!selectedTrainset) return;

    setIsSubmitting(true);
    try {
      await updateTrainset({
        id: selectedTrainset._id,
        status: editFormData.currentStatus,
        bayPosition: editFormData.bayPosition || undefined,
        notes: editFormData.notes || undefined,
      });
      toast.success(
        `Trainset ${selectedTrainset.trainsetNumber} updated successfully`,
      );
      setShowEditDialog(false);
      setSelectedTrainset(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update trainset",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddTrainset = async () => {
    if (!formData.trainsetNumber.trim()) {
      toast.error("Trainset number is required");
      return;
    }

    setIsSubmitting(true);
    try {
      await createTrainset({
        trainsetNumber: formData.trainsetNumber,
        currentStatus: formData.currentStatus,
        totalMileage: formData.totalMileage,
        brandingCampaign: formData.brandingCampaign || undefined,
        brandingTargetHours:
          formData.brandingTargetHours > 0
            ? formData.brandingTargetHours
            : undefined,
      });
      toast.success(`Trainset ${formData.trainsetNumber} added successfully`);
      setShowAddDialog(false);
      setFormData({
        trainsetNumber: "",
        currentStatus: "standby",
        totalMileage: 0,
        brandingCampaign: "",
        brandingTargetHours: 0,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add trainset",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (trainsets === undefined) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Train className="h-5 w-5" />
              Fleet Status Overview
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="flex items-center gap-1 text-xs text-white/60"
              >
                <Wifi className="h-3 w-3" />
                Connecting...
              </motion.div>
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
          <CardContent>
            <div className="rounded-lg border border-white/10 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead className="text-white/80">Trainset</TableHead>
                    <TableHead className="text-white/80">Status</TableHead>
                    <TableHead className="text-white/80">Mileage</TableHead>
                    <TableHead className="text-white/80">
                      Certificates
                    </TableHead>
                    <TableHead className="text-white/80">Job Cards</TableHead>
                    <TableHead className="text-white/80">Branding</TableHead>
                    <TableHead className="text-white/80">Operational</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(5)].map((_, i) => (
                    <TableRow key={i} className="border-white/10">
                      <TableCell>
                        <Skeleton className="h-4 w-24 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-20 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-16 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-12 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-12 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-24 bg-white/10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-5 rounded-full bg-white/10" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "service":
        return "bg-green-500/20 text-green-300 border-green-500/30";
      case "standby":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "ibl":
        return "bg-red-500/20 text-red-300 border-red-500/30";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  return (
    <div key={refreshKey}>
      <Card className="bg-white/10 backdrop-blur-xl border-white/20">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Train className="h-5 w-5" />
            Fleet Status Overview
            <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
              <Wifi className="h-3 w-3 mr-1" />
              Live
            </Badge>
            <span className="text-xs text-white/50 font-normal">
              Updated {getTimeAgo(lastUpdate)}
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="bg-green-500/20 border-green-500/30 text-green-300 hover:bg-green-500/30"
            >
              <Plus className="h-4 w-4 mr-1" /> Add Trainset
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
          <div className="rounded-lg border border-white/10 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-white/5">
                  <TableHead className="text-white/80">Trainset</TableHead>
                  <TableHead className="text-white/80">Status</TableHead>
                  <TableHead className="text-white/80">Mileage</TableHead>
                  <TableHead className="text-white/80">Certificates</TableHead>
                  <TableHead className="text-white/80">Job Cards</TableHead>
                  <TableHead className="text-white/80">Branding</TableHead>
                  <TableHead className="text-white/80">Operational</TableHead>
                  <TableHead className="text-white/80">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trainsets?.map((trainset, index) => (
                  <motion.tr
                    key={trainset._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.02 }}
                    className="border-white/10 hover:bg-white/5"
                  >
                    <TableCell className="font-medium text-white">
                      {trainset.trainsetNumber}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(trainset.currentStatus)}>
                        {trainset.currentStatus.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-white/70">
                      {trainset.totalMileage.toLocaleString()} km
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-white/70">
                          {trainset.certificateCount}
                        </span>
                        {trainset.expiredCertificates > 0 && (
                          <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                            {trainset.expiredCertificates} expired
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-white/70">
                          {trainset.openJobCards}
                        </span>
                        {trainset.criticalJobCards > 0 && (
                          <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                            {trainset.criticalJobCards} critical
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-white/70">
                      {trainset.brandingCampaign || "-"}
                    </TableCell>
                    <TableCell>
                      {trainset.isOperational ? (
                        <CheckCircle2 className="h-5 w-5 text-green-400" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-red-400" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditClick(trainset)}
                        className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add Trainset Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Add New Trainset</DialogTitle>
            <DialogDescription className="text-white/60">
              Add a new trainset to the fleet management system.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="trainsetNumber">Trainset Number *</Label>
              <Input
                id="trainsetNumber"
                placeholder="e.g., T-01"
                value={formData.trainsetNumber}
                onChange={(e) =>
                  setFormData({ ...formData, trainsetNumber: e.target.value })
                }
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Initial Status</Label>
              <Select
                value={formData.currentStatus}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    currentStatus: value as "service" | "standby" | "ibl",
                  })
                }
              >
                <SelectTrigger className="bg-white/5 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="service">Service</SelectItem>
                  <SelectItem value="standby">Standby</SelectItem>
                  <SelectItem value="ibl">IBL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mileage">Total Mileage (km)</Label>
              <Input
                id="mileage"
                type="number"
                placeholder="0"
                value={formData.totalMileage}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    totalMileage: parseInt(e.target.value) || 0,
                  })
                }
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="branding">Branding Campaign (Optional)</Label>
              <Input
                id="branding"
                placeholder="e.g., Coca-Cola"
                value={formData.brandingCampaign}
                onChange={(e) =>
                  setFormData({ ...formData, brandingCampaign: e.target.value })
                }
                className="bg-white/5 border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetHours">
                Branding Target Hours (Optional)
              </Label>
              <Input
                id="targetHours"
                type="number"
                placeholder="0"
                value={formData.brandingTargetHours}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    brandingTargetHours: parseInt(e.target.value) || 0,
                  })
                }
                className="bg-white/5 border-white/20 text-white"
              />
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
              onClick={handleAddTrainset}
              disabled={isSubmitting}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Add Trainset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Trainset Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Edit Trainset</DialogTitle>
            <DialogDescription className="text-white/60">
              Update trainset status and operational details.
            </DialogDescription>
          </DialogHeader>
          {selectedTrainset && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-white/80">Trainset Number</Label>
                <Input
                  value={selectedTrainset.trainsetNumber}
                  disabled
                  className="bg-white/5 border-white/20 text-white/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Current Status</Label>
                <Select
                  value={editFormData.currentStatus}
                  onValueChange={(value) =>
                    setEditFormData({
                      ...editFormData,
                      currentStatus: value as "service" | "standby" | "ibl",
                    })
                  }
                >
                  <SelectTrigger className="bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="standby">Standby</SelectItem>
                    <SelectItem value="ibl">IBL</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-bay">Bay Position</Label>
                <Input
                  id="edit-bay"
                  placeholder="e.g., Bay A-1"
                  value={editFormData.bayPosition}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      bayPosition: e.target.value,
                    })
                  }
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Input
                  id="edit-notes"
                  placeholder="Operational notes..."
                  value={editFormData.notes}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, notes: e.target.value })
                  }
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={isSubmitting}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Edit className="h-4 w-4 mr-2" />
              )}
              Update Trainset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
