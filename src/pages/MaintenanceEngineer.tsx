import { api } from "@/convex/React";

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
import { Bell, CheckSquare, Camera, Wrench, FileCheck2 } from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import { Id } from "@/convex/_generated/dataModel";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function MaintenanceEngineer() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "member").toLowerCase();
  const isAllowed =
    role === "maintenance" || role === "admin" || role === "superadmin";

  // Queries
  const alerts = useQuery(api.alerts.listUnresolved);
  const inspections = useQuery(api.pipeline.listInspections, {});

  // Mutations
  const createInspectionMutation = useMutation(api.pipeline.createInspection);
  const startInspectionMutation = useMutation(api.pipeline.startInspection);
  const completeInspectionMutation = useMutation(
    api.pipeline.completeInspection,
  );
  const generatePhotoUploadUrl = useMutation(
    api.maintenance.generatePhotoUploadUrl,
  );

  // Dialog states
  const [showInspectionDialog, setShowInspectionDialog] = useState(false);
  const [selectedInspection, setSelectedInspection] = useState<any>(null);
  const [checklist, setChecklist] = useState<
    Array<{ label: string; done: boolean }>
  >([]);
  const [report, setReport] = useState("");
  const [findings, setFindings] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isAllowed, navigate]);

  const handleCreateInspection = async (
    alertId: Id<"alerts">,
    trainsetId: Id<"trainsets">,
  ) => {
    try {
      await createInspectionMutation({ trainsetId, alertId });
      toast.success("Inspection created and alert acknowledged");
    } catch (error) {
      toast.error(
        `Failed to create inspection: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleStartInspection = async (
    inspectionId: Id<"maintenanceInspections">,
  ) => {
    try {
      await startInspectionMutation({ id: inspectionId });
      toast.success("Inspection started");
    } catch (error) {
      toast.error(
        `Failed to start inspection: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleOpenCompleteDialog = (inspection: any) => {
    setSelectedInspection(inspection);
    setChecklist(
      inspection.checklist || [
        { label: "Visual inspection", done: false },
        { label: "Component check", done: false },
        { label: "Calibration", done: false },
        { label: "Safety test", done: false },
      ],
    );
    setReport("");
    setShowInspectionDialog(true);
  };

  const handleCompleteInspection = async () => {
    if (!selectedInspection || !report) {
      toast.error("Please fill in the report");
      return;
    }

    setIsUploading(true);
    try {
      const photoIds: Id<"_storage">[] = [];

      // Upload photos if provided
      for (const file of photoFiles) {
        const uploadUrl = await generatePhotoUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        const { storageId } = await result.json();
        photoIds.push(storageId);
      }

      const result = await completeInspectionMutation({
        id: selectedInspection._id,
        checklist,
        report,
        findings,
        recommendations,
        photoIds: photoIds.length > 0 ? photoIds : undefined,
      });

      toast.success(
        `Inspection completed! Risk updated to ${result.updatedRisk}%`,
      );
      setShowInspectionDialog(false);
      setSelectedInspection(null);
      setReport("");
      setFindings("");
      setRecommendations("");
      setPhotoFiles([]);
    } catch (error) {
      toast.error(
        `Failed to complete inspection: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const acknowledgedInspections =
    inspections?.filter((i) => i.status === "acknowledged") || [];
  const inProgressInspections =
    inspections?.filter((i) => i.status === "in_progress") || [];
  const completedInspections =
    inspections?.filter((i) => i.status === "completed") || [];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #22c55e 0%, #0ea5e9 40%, #7c3aed 70%, #db2777 100%)",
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
              Maintenance Engineer
            </h1>
            <p className="text-xs text-white/60">
              Predictive alerts, inspections, job-cards
            </p>
          </div>
          <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
            {user.name || user.email}
          </Badge>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" /> Active Alerts
              </CardTitle>
              <CardDescription className="text-white/60">
                {alerts?.length || 0} unresolved alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {!alerts ? (
                <div className="text-white/70 text-sm">Loading alerts...</div>
              ) : alerts.length === 0 ? (
                <div className="text-white/70 text-sm">No active alerts</div>
              ) : (
                alerts.map((alert) => {
                  const enrichedAlert = alert as typeof alert & {
                    trainsetNumber?: string;
                  };
                  if (!alert.trainsetId) return null;

                  return (
                    <div
                      key={alert._id}
                      className="bg-white/5 border border-white/10 rounded-lg p-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-sm font-medium text-white">
                            Train {enrichedAlert.trainsetNumber || "Unknown"}
                          </div>
                          <div className="text-xs text-white/60">
                            {alert.message}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleCreateInspection(alert._id, alert.trainsetId!)
                          }
                          className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border-blue-500/30"
                        >
                          Create Inspection
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" /> Inspections
              </CardTitle>
              <CardDescription className="text-white/60">
                {acknowledgedInspections.length} pending,{" "}
                {inProgressInspections.length} in progress
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {!inspections ? (
                <div className="text-white/70 text-sm">
                  Loading inspections...
                </div>
              ) : inspections.length === 0 ? (
                <div className="text-white/70 text-sm">No inspections</div>
              ) : (
                [...acknowledgedInspections, ...inProgressInspections].map(
                  (inspection) => (
                    <div
                      key={inspection._id}
                      className="bg-white/5 border border-white/10 rounded-lg p-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge
                            className={
                              inspection.status === "acknowledged"
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                                : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                            }
                          >
                            {inspection.status}
                          </Badge>
                        </div>
                        <div className="flex gap-2">
                          {inspection.status === "acknowledged" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                handleStartInspection(inspection._id)
                              }
                              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
                            >
                              Start
                            </Button>
                          )}
                          {inspection.status === "in_progress" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                handleOpenCompleteDialog(inspection)
                              }
                              className="bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-300 border-fuchsia-500/30"
                            >
                              Complete
                            </Button>
                          )}
                        </div>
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
                <FileCheck2 className="h-5 w-5" /> Completed
              </CardTitle>
              <CardDescription className="text-white/60">
                {completedInspections.length} inspections closed
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {completedInspections.length === 0 ? (
                <div className="text-white/70 text-sm">
                  No completed inspections
                </div>
              ) : (
                completedInspections.slice(0, 5).map((inspection) => (
                  <div
                    key={inspection._id}
                    className="bg-white/5 border border-white/10 rounded-lg p-3"
                  >
                    <div className="text-xs text-white/60">
                      Completed{" "}
                      {inspection.completedAt
                        ? new Date(inspection.completedAt).toLocaleDateString()
                        : "—"}
                    </div>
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
              <div>✅ View assigned trains and jobs</div>
              <div>✅ Update/create/close job-cards</div>
              <div>✅ Upload photos/reports</div>
            </div>
            <div>
              <div>❌ View others' assignments</div>
              <div>❌ Override OCC decisions</div>
              <div>❌ Fleet-wide analytics/optimization internals</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Complete Inspection Dialog */}
      <Dialog
        open={showInspectionDialog}
        onOpenChange={setShowInspectionDialog}
      >
        <DialogContent className="bg-slate-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Complete Inspection</DialogTitle>
            <DialogDescription className="text-white/60">
              Fill out the checklist and provide a detailed report.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Checklist</Label>
              {checklist.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Checkbox
                    checked={item.done}
                    onCheckedChange={(checked) => {
                      const updated = [...checklist];
                      updated[index].done = !!checked;
                      setChecklist(updated);
                    }}
                  />
                  <span className="text-sm text-white/80">{item.label}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="report">Inspection Report *</Label>
              <Textarea
                id="report"
                placeholder="Overall inspection summary..."
                value={report}
                onChange={(e) => setReport(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="findings">Detailed Findings</Label>
              <Textarea
                id="findings"
                placeholder="Specific issues found, measurements, observations..."
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recommendations">Recommendations</Label>
              <Textarea
                id="recommendations"
                placeholder="Recommended actions, follow-up work needed..."
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                className="bg-white/10 border-white/20 text-white"
                rows={3}
              />
              <p className="text-xs text-white/60">
                If recommendations are detailed, a job card will be
                automatically created
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="photos">Upload Photos</Label>
              <Input
                id="photos"
                type="file"
                accept="image/*"
                multiple
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 0) {
                    const oversized = files.filter(
                      (f: File) => f.size > 10 * 1024 * 1024,
                    );
                    if (oversized.length > 0) {
                      toast.error("Each photo must be less than 10MB");
                      return;
                    }
                    setPhotoFiles(files);
                  }
                }}
                className="bg-white/10 border-white/20 text-white file:text-white"
              />
              {photoFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {photoFiles.map((file, idx) => (
                    <Badge
                      key={idx}
                      className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                    >
                      <Camera className="h-3 w-3 mr-1" />
                      {file.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowInspectionDialog(false)}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCompleteInspection}
              disabled={isUploading}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
            >
              {isUploading ? (
                <>
                  <Camera className="h-4 w-4 mr-2 animate-pulse" />
                  Uploading...
                </>
              ) : (
                <>
                  <FileCheck2 className="h-4 w-4 mr-2" />
                  Complete Inspection
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
