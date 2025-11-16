import { useQuery, useMutation } from "@/convex/React";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  AlertCircle,
  RefreshCw,
  Upload,
  FileText,
  Calendar,
  Eye,
  History,
  Plus,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";

export default function CertificatesPanel() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedCert, setSelectedCert] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);

  const expiringCerts = useQuery(api.certificates.getExpiring);
  const generateUploadUrl = useMutation(api.certificates.generateUploadUrl);
  const renewWithFile = useMutation(api.certificates.renewWithFile);
  const getCertificateFileUrl = useQuery(
    api.certificates.getCertificateFileUrl,
    selectedCert?.fileId ? { fileId: selectedCert.fileId } : "skip",
  );

  const handleViewHistory = (cert: any) => {
    setSelectedCert(cert);
    setHistoryDialogOpen(true);
  };

  const handleViewFile = async (fileId: string) => {
    const url = await getCertificateFileUrl;
    if (url) {
      window.open(url, "_blank");
    } else {
      toast.error("Certificate file not found");
    }
  };

  const [formData, setFormData] = useState({
    newExpiryDate: "",
    certificateNumber: "",
    issuedBy: "",
    file: null as File | null,
  });

  const handleRenewClick = (cert: any) => {
    setSelectedCert(cert);
    setFormData({
      newExpiryDate: "",
      certificateNumber: "",
      issuedBy: cert.issuedBy || "",
      file: null,
    });
    setRenewDialogOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/jpg",
      ];
      if (!validTypes.includes(file.type)) {
        toast.error("Please upload a PDF or image file");
        return;
      }
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB");
        return;
      }
      setFormData({ ...formData, file });
    }
  };

  const handleRenewSubmit = async () => {
    if (!selectedCert) return;

    // Validation
    if (!formData.newExpiryDate) {
      toast.error("Please select an expiry date");
      return;
    }
    if (!formData.certificateNumber) {
      toast.error("Please enter a certificate number");
      return;
    }
    if (!formData.issuedBy) {
      toast.error("Please enter the issuing authority");
      return;
    }

    const expiryTimestamp = new Date(formData.newExpiryDate).getTime();
    if (expiryTimestamp <= Date.now()) {
      toast.error("Expiry date must be in the future");
      return;
    }

    setIsUploading(true);
    try {
      let fileId: Id<"_storage"> | undefined = undefined;

      // Upload file if provided
      if (formData.file) {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": formData.file.type },
          body: formData.file,
        });
        const { storageId } = await result.json();
        fileId = storageId;
      }

      // Renew certificate
      await renewWithFile({
        id: selectedCert._id,
        newExpiryDate: expiryTimestamp,
        certificateNumber: formData.certificateNumber,
        issuedBy: formData.issuedBy,
        fileId,
      });

      toast.success("Certificate renewed successfully");
      setRenewDialogOpen(false);
      setSelectedCert(null);
      setRefreshKey((k) => k + 1);
    } catch (error: any) {
      toast.error(error.message || "Failed to renew certificate");
    } finally {
      setIsUploading(false);
    }
  };

  if (expiringCerts === undefined) {
    return (
      <div key={refreshKey}>
        <Card className="bg-white/10 backdrop-blur-xl border-white/20">
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Expiring Certificates (Next 7 Days)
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
          </CardContent>
        </Card>
      </div>
    );
  }

  const getDaysUntilExpiry = (expiryDate: number) => {
    const days = Math.ceil((expiryDate - Date.now()) / (24 * 60 * 60 * 1000));
    return days;
  };

  const getExpiryColor = (days: number) => {
    if (days <= 0) return "bg-red-500/20 text-red-300 border-red-500/30";
    if (days <= 3) return "bg-red-500/20 text-red-300 border-red-500/30";
    if (days <= 7)
      return "bg-yellow-500/20 text-yellow-300 border-yellow-500/30";
    return "bg-green-500/20 text-green-300 border-green-500/30";
  };

  const getExpiryLabel = (days: number) => {
    if (days <= 0) return `${Math.abs(days)} days overdue`;
    return `${days} days left`;
  };

  return (
    <div key={refreshKey}>
      <Card className="bg-white/10 backdrop-blur-xl border-white/20">
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Expiring Certificates (Next 7 Days)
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
            {expiringCerts.length === 0 ? (
              <div className="text-center py-12">
                <Shield className="h-12 w-12 text-green-400 mx-auto mb-4" />
                <p className="text-white/70">All certificates valid</p>
              </div>
            ) : (
              expiringCerts.map((cert, index) => {
                const daysLeft = getDaysUntilExpiry(cert.expiryDate);
                return (
                  <motion.div
                    key={cert._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        <AlertCircle className="h-5 w-5 text-yellow-400 mt-1" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-white/10 text-white border-white/20">
                              {cert.trainsetNumber}
                            </Badge>
                            <Badge className={getExpiryColor(daysLeft)}>
                              {getExpiryLabel(daysLeft)}
                            </Badge>
                          </div>
                          <p className="text-white font-medium mb-1">
                            {cert.certificateType
                              .replace(/_/g, " ")
                              .toUpperCase()}
                          </p>
                          <p className="text-white/70 text-sm">
                            Issued by: {cert.issuedBy} • Cert #:{" "}
                            {cert.certificateNumber}
                          </p>
                          <p className="text-white/60 text-xs mt-1">
                            Expires:{" "}
                            {new Date(cert.expiryDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {cert.fileId && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedCert(cert);
                              // Wait for query to update, then open
                              setTimeout(() => {
                                const url = getCertificateFileUrl;
                                if (url) window.open(url, "_blank");
                                else toast.error("Certificate file not found");
                              }, 100);
                            }}
                            className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        {cert.previousVersions &&
                          cert.previousVersions.length > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewHistory(cert)}
                              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                            >
                              <History className="h-4 w-4" />
                            </Button>
                          )}
                        <Button
                          size="sm"
                          onClick={() => handleRenewClick(cert)}
                          className="bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/30"
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Renew
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Certificate History Dialog */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-xl border-white/20 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">
              Certificate Renewal History
            </DialogTitle>
          </DialogHeader>
          {selectedCert && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-white/70 mb-2">
                  Certificate:{" "}
                  <span className="font-medium text-white">
                    {selectedCert.certificateType
                      .replace(/_/g, " ")
                      .toUpperCase()}
                  </span>
                </p>
                <p className="text-sm text-white/70">
                  Trainset:{" "}
                  <span className="font-medium text-white">
                    {selectedCert.trainsetNumber}
                  </span>
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-white font-medium">Current Version</h4>
                <div className="bg-white/5 border border-white/10 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-white/60">Cert #:</span>
                      <span className="text-white ml-2">
                        {selectedCert.certificateNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/60">Issued By:</span>
                      <span className="text-white ml-2">
                        {selectedCert.issuedBy}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/60">Issue Date:</span>
                      <span className="text-white ml-2">
                        {new Date(selectedCert.issueDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/60">Expiry Date:</span>
                      <span className="text-white ml-2">
                        {new Date(selectedCert.expiryDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {selectedCert.previousVersions &&
                selectedCert.previousVersions.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-white font-medium">
                      Previous Versions ({selectedCert.previousVersions.length})
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {selectedCert.previousVersions.map(
                        (version: any, idx: number) => (
                          <div
                            key={idx}
                            className="bg-white/5 border border-white/10 rounded-lg p-3"
                          >
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <div>
                                <span className="text-white/60">Cert #:</span>
                                <span className="text-white ml-2">
                                  {version.certificateNumber}
                                </span>
                              </div>
                              <div>
                                <span className="text-white/60">Renewed:</span>
                                <span className="text-white ml-2">
                                  {new Date(
                                    version.renewedAt,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="col-span-2">
                                <span className="text-white/60">Expired:</span>
                                <span className="text-white ml-2">
                                  {new Date(
                                    version.expiryDate,
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}

              <div className="flex justify-end pt-4">
                <Button
                  onClick={() => setHistoryDialogOpen(false)}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Renew Certificate Dialog */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent className="bg-gray-900/95 backdrop-blur-xl border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Renew Certificate</DialogTitle>
          </DialogHeader>
          {selectedCert && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-white/70 mb-2">
                  Renewing:{" "}
                  <span className="font-medium text-white">
                    {selectedCert.certificateType
                      .replace(/_/g, " ")
                      .toUpperCase()}
                  </span>
                </p>
                <p className="text-sm text-white/70">
                  Trainset:{" "}
                  <span className="font-medium text-white">
                    {selectedCert.trainsetNumber}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiryDate" className="text-white">
                  New Expiry Date *
                </Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={formData.newExpiryDate}
                  onChange={(e) =>
                    setFormData({ ...formData, newExpiryDate: e.target.value })
                  }
                  className="bg-white/10 border-white/20 text-white"
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="certNumber" className="text-white">
                  Certificate Number *
                </Label>
                <Input
                  id="certNumber"
                  value={formData.certificateNumber}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      certificateNumber: e.target.value,
                    })
                  }
                  placeholder="e.g., CERT-2024-001"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="issuedBy" className="text-white">
                  Issued By *
                </Label>
                <Input
                  id="issuedBy"
                  value={formData.issuedBy}
                  onChange={(e) =>
                    setFormData({ ...formData, issuedBy: e.target.value })
                  }
                  placeholder="e.g., S&T Department"
                  className="bg-white/10 border-white/20 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="file" className="text-white">
                  Upload Certificate (PDF/Image)
                </Label>
                <Input
                  id="file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="bg-white/10 border-white/20 text-white file:text-white"
                />
                {formData.file && (
                  <p className="text-sm text-green-400 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    {formData.file.name}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleRenewSubmit}
                  disabled={isUploading}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
                >
                  {isUploading ? "Uploading..." : "Renew Certificate"}
                </Button>
                <Button
                  onClick={() => setRenewDialogOpen(false)}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={isUploading}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
