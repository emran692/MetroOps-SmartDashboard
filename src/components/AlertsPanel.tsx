import { useQuery, useMutation } from "@/convex/React";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  Eye,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Id } from "@/convex/_generated/dataModel";

export default function AlertsPanel() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState("");

  const alerts = useQuery(api.alerts.listUnresolved) as
    | Array<{
        _id: string;
        trainsetId?: string;
        alertType: string;
        severity: string;
        message: string;
        isResolved: boolean;
        trainsetNumber?: string;
        status?: string;
        assignedTo?: string;
        dueDate?: number;
      }>
    | undefined;

  const resolveWithProof = useMutation(api.alerts.resolveWithProof);
  const generateProofUploadUrl = useMutation(api.alerts.generateProofUploadUrl);
  const verifyAndClose = useMutation(api.alerts.verifyAndClose);
  const getProofFileUrl = useQuery(
    api.alerts.getProofFileUrl,
    selectedAlert?.resolutionProof?.[0]
      ? { fileId: selectedAlert.resolutionProof[0] }
      : "skip",
  );

  const [formData, setFormData] = useState({
    correctiveAction: "",
    resolutionNotes: "",
    proofFiles: [] as File[],
  });

  const handleResolveClick = (alert: any) => {
    setSelectedAlert(alert);
    setFormData({
      correctiveAction: "",
      resolutionNotes: "",
      proofFiles: [],
    });
    setResolveDialogOpen(true);
  };

  const handleVerifyClick = (alert: any) => {
    setSelectedAlert(alert);
    setVerificationNotes("");
    setVerifyDialogOpen(true);
  };

  const handleVerifySubmit = async (approved: boolean) => {
    if (!selectedAlert) return;

    try {
      await verifyAndClose({
        id: selectedAlert._id,
        approved,
        verificationNotes: verificationNotes || undefined,
      });

      toast.success(
        approved
          ? "Alert verified and closed"
          : "Resolution rejected - sent back for rework",
      );
      setVerifyDialogOpen(false);
      setSelectedAlert(null);
      setVerificationNotes("");
      setRefreshKey((k) => k + 1);
    } catch (error: any) {
      toast.error(error.message || "Failed to verify alert");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      // Validate file types
      const validTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/jpg",
      ];
      const invalidFiles = files.filter((f) => !validTypes.includes(f.type));
      if (invalidFiles.length > 0) {
        toast.error("Please upload only PDF or image files");
        return;
      }
      // Validate file sizes (max 10MB each)
      const oversizedFiles = files.filter((f) => f.size > 10 * 1024 * 1024);
      if (oversizedFiles.length > 0) {
        toast.error("Each file must be less than 10MB");
        return;
      }
      setFormData({ ...formData, proofFiles: files });
    }
  };

  const handleResolveSubmit = async () => {
    if (!selectedAlert) return;

    // Validation
    if (
      !formData.correctiveAction ||
      formData.correctiveAction.trim().length < 10
    ) {
      toast.error("Corrective action must be at least 10 characters");
      return;
    }
    if (
      !formData.resolutionNotes ||
      formData.resolutionNotes.trim().length < 20
    ) {
      toast.error("Resolution notes must be at least 20 characters");
      return;
    }

    // For critical alerts, require proof
    if (
      selectedAlert.severity === "critical" &&
      formData.proofFiles.length === 0
    ) {
      toast.error("Critical alerts require photo/document proof");
      return;
    }

    setIsUploading(true);
    try {
      const proofFileIds: Id<"_storage">[] = [];

      // Upload proof files if provided
      for (const file of formData.proofFiles) {
        const uploadUrl = await generateProofUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        const { storageId } = await result.json();
        proofFileIds.push(storageId);
      }

      // Resolve alert with proof
      await resolveWithProof({
        id: selectedAlert._id,
        correctiveAction: formData.correctiveAction,
        resolutionNotes: formData.resolutionNotes,
        proofFileIds: proofFileIds.length > 0 ? proofFileIds : undefined,
      });

      toast.success("Alert resolved and submitted for verification");
      setResolveDialogOpen(false);
      setSelectedAlert(null);
      setRefreshKey((k) => k + 1);
    } catch (error: any) {
      toast.error(error.message || "Failed to resolve alert");
    } finally {
      setIsUploading(false);
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-red-400" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-400" />;
      case "info":
        return <Info className="h-5 w-5 text-blue-400" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-500/20 text-red-300 border-red-500/30";
      case "warning":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
      case "info":
        return "bg-blue-500/20 text-blue-300 border-blue-500/30";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/30";
    }
  };

  if (alerts === undefined) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Active Alerts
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

  return (
    <>
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Active Alerts ({alerts.length})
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
            <div className="space-y-4">
              {alerts.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle2 className="h-12 w-12 text-green-400 mx-auto mb-4" />
                  <p className="text-white/70">No active alerts</p>
                </div>
              ) : (
                alerts.map((alert, index) => (
                  <motion.div
                    key={alert._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        {getSeverityIcon(alert.severity)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={getSeverityColor(alert.severity)}>
                              {alert.severity.toUpperCase()}
                            </Badge>
                            {alert.trainsetNumber && (
                              <Badge className="bg-white/10 text-white border-white/20">
                                {alert.trainsetNumber}
                              </Badge>
                            )}
                          </div>
                          <p className="text-white font-medium mb-1">
                            {alert.alertType.replace(/_/g, " ").toUpperCase()}
                          </p>
                          <p className="text-white/70 text-sm">
                            {alert.message}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        {alert.status && alert.status !== "open" && (
                          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-xs">
                            {alert.status.replace(/_/g, " ").toUpperCase()}
                          </Badge>
                        )}
                        {alert.dueDate && (
                          <span className="text-xs text-white/60">
                            Due: {new Date(alert.dueDate).toLocaleString()}
                          </span>
                        )}
                        {alert.status === "pending_verification" ? (
                          <Button
                            size="sm"
                            onClick={() => handleVerifyClick(alert)}
                            className="bg-purple-500/20 text-purple-300 border-purple-500/30 hover:bg-purple-500/30"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Verify
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleResolveClick(alert)}
                            className="bg-green-500/20 text-green-300 border-green-500/30 hover:bg-green-500/30"
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resolve Alert Dialog */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-xl border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Resolve Alert</DialogTitle>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={getSeverityColor(selectedAlert.severity)}>
                    {selectedAlert.severity.toUpperCase()}
                  </Badge>
                  {selectedAlert.trainsetNumber && (
                    <Badge className="bg-white/10 text-white border-white/20">
                      {selectedAlert.trainsetNumber}
                    </Badge>
                  )}
                </div>
                <p className="text-white font-medium mb-1">
                  {selectedAlert.alertType.replace(/_/g, " ").toUpperCase()}
                </p>
                <p className="text-white/70 text-sm">{selectedAlert.message}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="correctiveAction" className="text-white">
                  Corrective Action Taken *{" "}
                  <span className="text-xs text-white/60">
                    (min 10 characters)
                  </span>
                </Label>
                <Textarea
                  id="correctiveAction"
                  value={formData.correctiveAction}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      correctiveAction: e.target.value,
                    })
                  }
                  placeholder="Describe the specific action taken to resolve this alert..."
                  className="bg-white/10 border-white/20 text-white min-h-[80px]"
                  maxLength={500}
                />
                <span className="text-xs text-white/50">
                  {formData.correctiveAction.length}/500
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="resolutionNotes" className="text-white">
                  Resolution Notes *{" "}
                  <span className="text-xs text-white/60">
                    (min 20 characters)
                  </span>
                </Label>
                <Textarea
                  id="resolutionNotes"
                  value={formData.resolutionNotes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resolutionNotes: e.target.value,
                    })
                  }
                  placeholder="Provide detailed notes about the resolution, including any observations, measurements, or follow-up actions..."
                  className="bg-white/10 border-white/20 text-white min-h-[100px]"
                  maxLength={1000}
                />
                <span className="text-xs text-white/50">
                  {formData.resolutionNotes.length}/1000
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="proofFiles" className="text-white">
                  Upload Proof (Photos/Documents){" "}
                  {selectedAlert.severity === "critical" && (
                    <span className="text-red-400">*</span>
                  )}
                </Label>
                <Input
                  id="proofFiles"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  onChange={handleFileChange}
                  className="bg-white/10 border-white/20 text-white file:text-white"
                />
                {formData.proofFiles.length > 0 && (
                  <div className="space-y-1">
                    {formData.proofFiles.map((file, idx) => (
                      <p
                        key={idx}
                        className="text-sm text-green-400 flex items-center gap-2"
                      >
                        <FileText className="h-4 w-4" />
                        {file.name} ({(file.size / 1024).toFixed(1)} KB)
                      </p>
                    ))}
                  </div>
                )}
                <p className="text-xs text-white/60">
                  {selectedAlert.severity === "critical"
                    ? "Critical alerts require photo/document proof. Max 10MB per file."
                    : "Optional: Upload photos or documents as proof. Max 10MB per file."}
                </p>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleResolveSubmit}
                  disabled={isUploading}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                >
                  {isUploading ? (
                    <>
                      <Upload className="h-4 w-4 mr-2 animate-pulse" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Submit Resolution
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => setResolveDialogOpen(false)}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={isUploading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Verify Alert Dialog */}
      <Dialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-xl border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">
              Verify Alert Resolution
            </DialogTitle>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={getSeverityColor(selectedAlert.severity)}>
                    {selectedAlert.severity.toUpperCase()}
                  </Badge>
                  {selectedAlert.trainsetNumber && (
                    <Badge className="bg-white/10 text-white border-white/20">
                      {selectedAlert.trainsetNumber}
                    </Badge>
                  )}
                </div>
                <p className="text-white font-medium mb-1">
                  {selectedAlert.alertType.replace(/_/g, " ").toUpperCase()}
                </p>
                <p className="text-white/70 text-sm">{selectedAlert.message}</p>
              </div>

              {/* Show submitted resolution details */}
              {selectedAlert.correctiveAction && (
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <h4 className="text-white font-medium mb-2">
                    Corrective Action Taken:
                  </h4>
                  <p className="text-white/80 text-sm">
                    {selectedAlert.correctiveAction}
                  </p>
                </div>
              )}

              {selectedAlert.resolutionNotes && (
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <h4 className="text-white font-medium mb-2">
                    Resolution Notes:
                  </h4>
                  <p className="text-white/80 text-sm">
                    {selectedAlert.resolutionNotes}
                  </p>
                </div>
              )}

              {selectedAlert.resolutionProof &&
                selectedAlert.resolutionProof.length > 0 && (
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-2">
                      Proof Attached:
                    </h4>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-green-400" />
                      <span className="text-sm text-white/80">
                        {selectedAlert.resolutionProof.length} file(s) uploaded
                      </span>
                      {getProofFileUrl && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(getProofFileUrl, "_blank")}
                          className="ml-auto bg-white/10 border-white/20 text-white hover:bg-white/20"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      )}
                    </div>
                  </div>
                )}

              <div className="space-y-2">
                <Label htmlFor="verificationNotes" className="text-white">
                  Verification Notes (Optional)
                </Label>
                <Textarea
                  id="verificationNotes"
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  placeholder="Add any notes about your verification decision..."
                  className="bg-white/10 border-white/20 text-white min-h-[80px]"
                  maxLength={500}
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={() => handleVerifySubmit(true)}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                >
                  <ThumbsUp className="h-4 w-4 mr-2" />
                  Approve & Close
                </Button>
                <Button
                  onClick={() => handleVerifySubmit(false)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white"
                >
                  <ThumbsDown className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={() => setVerifyDialogOpen(false)}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
