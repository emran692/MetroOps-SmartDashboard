import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import { Id } from "@/convex/_generated/dataModel";

interface TrainProfileModalProps {
  trainsetId: Id<"trainsets"> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function TrainProfileModal({
  trainsetId,
  open,
  onOpenChange,
}: TrainProfileModalProps) {
  const trainDetails = useQuery(
    api.trainsets.get,
    trainsetId ? { id: trainsetId } : "skip",
  );

  if (!trainDetails) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-slate-900 border-white/20 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="text-white/70">Loading train details...</div>
        </DialogContent>
      </Dialog>
    );
  }

  const allCertsValid = trainDetails.certificates.every(
    (cert) => cert.isValid && cert.expiryDate > Date.now(),
  );
  const expiringSoon = trainDetails.certificates.filter((cert) => {
    const daysUntilExpiry =
      (cert.expiryDate - Date.now()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry <= 14 && daysUntilExpiry > 0;
  });

  const openJobCards = trainDetails.jobCards.filter(
    (jc) => jc.status !== "completed",
  );
  const criticalJobs = openJobCards.filter((jc) => jc.priority === "critical");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-white/20 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-3">
            Train {trainDetails.trainsetNumber} - Detailed Profile
            <Badge
              className={
                trainDetails.currentStatus === "service"
                  ? "bg-green-500/20 text-green-300 border-green-500/30"
                  : trainDetails.currentStatus === "standby"
                    ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                    : "bg-amber-500/20 text-amber-300 border-amber-500/30"
              }
            >
              {trainDetails.currentStatus.toUpperCase()}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Fitness Status */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {allCertsValid ? (
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-400" />
                )}
                Fitness Certificates
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {trainDetails.certificates.map((cert) => {
                const daysUntilExpiry = Math.floor(
                  (cert.expiryDate - Date.now()) / (1000 * 60 * 60 * 24),
                );
                const isExpired = daysUntilExpiry < 0;
                const isExpiringSoon =
                  daysUntilExpiry <= 14 && daysUntilExpiry >= 0;

                return (
                  <div
                    key={cert._id}
                    className="flex items-center justify-between bg-white/5 p-3 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {isExpired ? (
                        <XCircle className="h-4 w-4 text-red-400" />
                      ) : isExpiringSoon ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-400" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                      )}
                      <span className="font-medium">
                        {cert.certificateType}
                      </span>
                    </div>
                    <div className="text-right">
                      <div
                        className={
                          isExpired
                            ? "text-red-300"
                            : isExpiringSoon
                              ? "text-yellow-300"
                              : "text-white/70"
                        }
                      >
                        {isExpired
                          ? "EXPIRED"
                          : `Valid for ${daysUntilExpiry} days`}
                      </div>
                      <div className="text-xs text-white/50">
                        Until {new Date(cert.expiryDate).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Job Cards */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Wrench className="h-5 w-5" />
                Job Cards
                {criticalJobs.length > 0 && (
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                    {criticalJobs.length} Critical
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {openJobCards.length === 0 ? (
                <div className="text-white/50 text-sm">No open job cards</div>
              ) : (
                openJobCards.map((job) => (
                  <div
                    key={job._id}
                    className="bg-white/5 p-3 rounded-lg space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{job.description}</span>
                      <Badge
                        className={
                          job.priority === "critical"
                            ? "bg-red-500/20 text-red-300 border-red-500/30"
                            : job.priority === "major"
                              ? "bg-orange-500/20 text-orange-300 border-orange-500/30"
                              : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                        }
                      >
                        {job.priority.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-sm text-white/70">
                      Status: {job.status} • Started:{" "}
                      {new Date(job.createdDate).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Mileage & Performance */}
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Mileage & Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-white/60">Total Mileage</div>
                <div className="text-2xl font-bold">
                  {trainDetails.totalMileage.toLocaleString()} km
                </div>
              </div>
              <div>
                <div className="text-sm text-white/60">Failure Risk</div>
                <div className="text-2xl font-bold">
                  {trainDetails.failureRisk
                    ? `${trainDetails.failureRisk}%`
                    : "N/A"}
                </div>
              </div>
              {trainDetails.brandingCampaign && (
                <>
                  <div>
                    <div className="text-sm text-white/60">
                      Branding Campaign
                    </div>
                    <div className="text-lg font-medium">
                      {trainDetails.brandingCampaign}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-white/60">
                      Hours This Month
                    </div>
                    <div className="text-lg font-medium">
                      {trainDetails.brandingHoursThisMonth} /{" "}
                      {trainDetails.brandingTargetHours || 0}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Recent Mileage History */}
          {trainDetails.mileageHistory &&
            trainDetails.mileageHistory.length > 0 && (
              <Card className="bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-lg">
                    Recent Mileage History (Last 30 Days)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {trainDetails.mileageHistory.map((log) => (
                      <div
                        key={log._id}
                        className="flex justify-between text-sm"
                      >
                        <span className="text-white/70">
                          {new Date(log.date).toLocaleDateString()}
                        </span>
                        <span className="text-white">
                          {log.dailyMileage} km
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Notes */}
          {trainDetails.notes && (
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-lg">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-white/70 text-sm">{trainDetails.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
