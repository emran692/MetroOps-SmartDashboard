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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ClipboardList,
  Download,
  Mail,
  TrendingUp,
  Plus,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Send,
  Calendar,
  BarChart3,
  Lightbulb,
  Phone,
  MessageSquare,
  Bell,
  ArrowUpCircle,
} from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";

import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";

export default function BrandingDashboard() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || "member").toLowerCase();
  const isAllowed =
    role === "branding" || role === "admin" || role === "superadmin";

  // Queries
  const campaigns = useQuery(api.branding.listBrandingCampaigns, {});
  const alerts = useQuery(api.branding.listBrandingAlerts, {});
  const trainsets = useQuery(api.trainsets.list, {});
  const latestReport = useQuery(api.pipeline.latestBrandingReport);

  // Mutations
  const createCampaign = useMutation(api.branding.createBrandingCampaign);
  const updateCampaign = useMutation(api.branding.updateBrandingCampaign);
  const deleteCampaign = useMutation(api.branding.deleteBrandingCampaign);
  const acknowledgeAlert = useMutation(api.branding.acknowledgeBrandingAlert);
  const requestPriority = useMutation(api.branding.requestOCCPriority);

  // Actions
  const generateReportAction = useAction(api.pipeline.generateBrandingReport);
  const sendEmail = useAction(api.branding.sendAdvertiserEmail);

  // State
  const [isGenerating, setIsGenerating] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [priorityDialogOpen, setPriorityDialogOpen] = useState(false);
  const [forecastDialogOpen, setForecastDialogOpen] = useState(false);

  const [selectedCampaign, setSelectedCampaign] =
    useState<Id<"brandingCampaigns"> | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Form states
  const [newCampaign, setNewCampaign] = useState({
    name: "",
    advertiserName: "",
    trainsetId: "" as Id<"trainsets">,
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    targetHoursPerMonth: 300,
    penaltyRatePerHour: 100,
    bonusRatePerHour: 50,
  });

  const [emailForm, setEmailForm] = useState({
    subject: "",
    body: "",
  });

  const [priorityForm, setPriorityForm] = useState({
    urgency: "routine",
    reason: "",
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate("/auth");
  }, [isLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isLoading && user && !isAllowed) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, user, isAllowed, navigate]);

  const handleCreateCampaign = async () => {
    try {
      await createCampaign({
        ...newCampaign,
        startDate: new Date(newCampaign.startDate).getTime(),
        endDate: new Date(newCampaign.endDate).getTime(),
      });
      toast.success("Campaign created successfully");
      setCreateDialogOpen(false);
      setNewCampaign({
        name: "",
        advertiserName: "",
        trainsetId: "" as Id<"trainsets">,
        startDate: new Date().toISOString().split("T")[0],
        endDate: "",
        targetHoursPerMonth: 300,
        penaltyRatePerHour: 100,
        bonusRatePerHour: 50,
      });
    } catch (error) {
      toast.error(
        `Failed to create campaign: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleDeleteCampaign = async (campaignId: Id<"brandingCampaigns">) => {
    if (!confirm("Are you sure you want to delete this campaign?")) return;

    try {
      await deleteCampaign({ campaignId });
      toast.success("Campaign deleted");
    } catch (error) {
      toast.error(
        `Failed to delete: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleAcknowledgeAlert = async (alertId: Id<"brandingAlerts">) => {
    try {
      await acknowledgeAlert({ alertId });
      toast.success("Alert acknowledged");
    } catch (error) {
      toast.error(
        `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleRequestPriority = async () => {
    if (!selectedCampaign) return;

    try {
      await requestPriority({
        campaignId: selectedCampaign,
        urgency: priorityForm.urgency,
        reason: priorityForm.reason,
      });
      toast.success("Priority request sent to OCC");
      setPriorityDialogOpen(false);
      setPriorityForm({ urgency: "routine", reason: "" });
    } catch (error) {
      toast.error(
        `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleSendEmail = async () => {
    if (!selectedCampaign) return;

    try {
      await sendEmail({
        campaignId: selectedCampaign,
        subject: emailForm.subject,
        body: emailForm.body,
      });
      toast.success("Email sent to advertiser");
      setEmailDialogOpen(false);
      setEmailForm({ subject: "", body: "" });
    } catch (error) {
      toast.error(
        `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    try {
      await generateReportAction({ date: Date.now() });
      toast.success("Report generated successfully");
    } catch (error) {
      toast.error(
        `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadReport = () => {
    if (!latestReport?.csv) {
      toast.error("No report available");
      return;
    }

    const blob = new Blob([latestReport.csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `branding-report-${new Date(latestReport.date).toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  const filteredCampaigns =
    campaigns?.filter(
      (c) => filterStatus === "all" || c.riskLevel === filterStatus,
    ) || [];

  const availableTrainsets =
    trainsets?.filter((t) => !t.brandingCampaign) || [];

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
              "linear-gradient(135deg, #f59e0b 0%, #ef4444 30%, #a78bfa 70%, #22d3ee 100%)",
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
              Branding Campaign Management
            </h1>
            <p className="text-xs text-white/60">
              Active campaigns, alerts, and communications
            </p>
          </div>
          <div className="flex items-center gap-3">
            {alerts && alerts.length > 0 && (
              <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                <Bell className="h-3 w-3 mr-1" />
                {alerts.length} Alerts
              </Badge>
            )}
            <Badge className="bg-orange-500/20 text-orange-300 border-orange-500/30">
              {user.name || user.email}
            </Badge>
          </div>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="bg-white/10 border-white/20">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
            <TabsTrigger value="alerts">
              Alerts ({alerts?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Campaigns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {campaigns?.length || 0}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    On Track
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-400">
                    {campaigns?.filter((c) => c.riskLevel === "on_track")
                      .length || 0}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">At Risk</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-400">
                    {campaigns?.filter(
                      (c) =>
                        c.riskLevel === "at_risk" || c.riskLevel === "critical",
                    ).length || 0}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    Active Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-400">
                    {alerts?.length || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle>Campaign Progress</CardTitle>
                <CardDescription className="text-white/60">
                  Real-time monitoring of active campaigns
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {filteredCampaigns.length === 0 ? (
                  <div className="text-center py-8 text-white/60">
                    <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No active campaigns</p>
                    <Button
                      onClick={() => setCreateDialogOpen(true)}
                      className="mt-4 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Campaign
                    </Button>
                  </div>
                ) : (
                  filteredCampaigns.map((campaign) => (
                    <div
                      key={campaign._id}
                      className="space-y-2 p-4 rounded-lg bg-white/5 border border-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{campaign.name}</h4>
                          <p className="text-sm text-white/60">
                            {campaign.trainsetNumber} •{" "}
                            {campaign.advertiserName}
                          </p>
                        </div>
                        <Badge
                          className={
                            campaign.riskLevel === "on_track"
                              ? "bg-green-500/20 text-green-300 border-green-500/30"
                              : campaign.riskLevel === "at_risk"
                                ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                                : campaign.riskLevel === "critical"
                                  ? "bg-red-500/20 text-red-300 border-red-500/30"
                                  : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                          }
                        >
                          {campaign.riskLevel.replace("_", " ").toUpperCase()}
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>
                            {campaign.currentHours}h /{" "}
                            {campaign.targetHoursPerMonth}h
                          </span>
                          <span>{Math.round(campaign.progress)}%</span>
                        </div>
                        <Progress value={campaign.progress} className="h-2" />
                      </div>

                      <div className="flex items-center justify-between text-sm text-white/70">
                        <span>{campaign.daysRemaining} days remaining</span>
                        {campaign.riskLevel !== "on_track" && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedCampaign(campaign._id);
                              setPriorityDialogOpen(true);
                            }}
                            className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 h-7"
                          >
                            <ArrowUpCircle className="h-3 w-3 mr-1" />
                            Request Priority
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Campaigns Tab */}
          <TabsContent value="campaigns" className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[180px] bg-white/10 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Campaigns</SelectItem>
                    <SelectItem value="on_track">On Track</SelectItem>
                    <SelectItem value="at_risk">At Risk</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="exceeded">Exceeded</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Dialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Campaign
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-gray-900 border-white/20 text-white">
                  <DialogHeader>
                    <DialogTitle>Create New Campaign</DialogTitle>
                    <DialogDescription className="text-white/60">
                      Set up a new branding campaign for a trainset
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div>
                      <Label>Campaign Name</Label>
                      <Input
                        value={newCampaign.name}
                        onChange={(e) =>
                          setNewCampaign({
                            ...newCampaign,
                            name: e.target.value,
                          })
                        }
                        placeholder="e.g., Coca-Cola Summer 2024"
                        className="bg-white/10 border-white/20 text-white"
                      />
                    </div>

                    <div>
                      <Label>Advertiser Name</Label>
                      <Input
                        value={newCampaign.advertiserName}
                        onChange={(e) =>
                          setNewCampaign({
                            ...newCampaign,
                            advertiserName: e.target.value,
                          })
                        }
                        placeholder="e.g., Coca-Cola India"
                        className="bg-white/10 border-white/20 text-white"
                      />
                    </div>

                    <div>
                      <Label>Trainset</Label>
                      <Select
                        value={newCampaign.trainsetId}
                        onValueChange={(value) =>
                          setNewCampaign({
                            ...newCampaign,
                            trainsetId: value as Id<"trainsets">,
                          })
                        }
                      >
                        <SelectTrigger className="bg-white/10 border-white/20 text-white">
                          <SelectValue placeholder="Select trainset" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableTrainsets.map((t) => (
                            <SelectItem key={t._id} value={t._id}>
                              {t.trainsetNumber}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Start Date</Label>
                        <Input
                          type="date"
                          value={newCampaign.startDate}
                          onChange={(e) =>
                            setNewCampaign({
                              ...newCampaign,
                              startDate: e.target.value,
                            })
                          }
                          className="bg-white/10 border-white/20 text-white"
                        />
                      </div>

                      <div>
                        <Label>End Date</Label>
                        <Input
                          type="date"
                          value={newCampaign.endDate}
                          onChange={(e) =>
                            setNewCampaign({
                              ...newCampaign,
                              endDate: e.target.value,
                            })
                          }
                          className="bg-white/10 border-white/20 text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Target Hours/Month</Label>
                      <Input
                        type="number"
                        value={newCampaign.targetHoursPerMonth}
                        onChange={(e) =>
                          setNewCampaign({
                            ...newCampaign,
                            targetHoursPerMonth: parseInt(e.target.value),
                          })
                        }
                        className="bg-white/10 border-white/20 text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Penalty Rate (₹/hour)</Label>
                        <Input
                          type="number"
                          value={newCampaign.penaltyRatePerHour}
                          onChange={(e) =>
                            setNewCampaign({
                              ...newCampaign,
                              penaltyRatePerHour: parseInt(e.target.value),
                            })
                          }
                          className="bg-white/10 border-white/20 text-white"
                        />
                      </div>

                      <div>
                        <Label>Bonus Rate (₹/hour)</Label>
                        <Input
                          type="number"
                          value={newCampaign.bonusRatePerHour}
                          onChange={(e) =>
                            setNewCampaign({
                              ...newCampaign,
                              bonusRatePerHour: parseInt(e.target.value),
                            })
                          }
                          className="bg-white/10 border-white/20 text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setCreateDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateCampaign}
                      className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300"
                    >
                      Create Campaign
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead className="text-white/80">Campaign</TableHead>
                      <TableHead className="text-white/80">Trainset</TableHead>
                      <TableHead className="text-white/80">Progress</TableHead>
                      <TableHead className="text-white/80">Status</TableHead>
                      <TableHead className="text-white/80">Days Left</TableHead>
                      <TableHead className="text-white/80">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCampaigns.map((campaign) => (
                      <TableRow key={campaign._id} className="border-white/10">
                        <TableCell>
                          <div>
                            <div className="font-medium">{campaign.name}</div>
                            <div className="text-sm text-white/60">
                              {campaign.advertiserName}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{campaign.trainsetNumber}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">
                              {campaign.currentHours}h /{" "}
                              {campaign.targetHoursPerMonth}h
                            </div>
                            <Progress
                              value={campaign.progress}
                              className="h-1"
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              campaign.riskLevel === "on_track"
                                ? "bg-green-500/20 text-green-300"
                                : campaign.riskLevel === "at_risk"
                                  ? "bg-yellow-500/20 text-yellow-300"
                                  : campaign.riskLevel === "critical"
                                    ? "bg-red-500/20 text-red-300"
                                    : "bg-blue-500/20 text-blue-300"
                            }
                          >
                            {campaign.riskLevel.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>{campaign.daysRemaining}d</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedCampaign(campaign._id);
                                setEmailDialogOpen(true);
                                setEmailForm({
                                  subject: `${campaign.name} - Progress Update`,
                                  body: `Dear ${campaign.advertiserName},\n\nYour campaign "${campaign.name}" on trainset ${campaign.trainsetNumber} has achieved ${campaign.currentHours} hours out of ${campaign.targetHoursPerMonth} target hours (${Math.round(campaign.progress)}%).\n\nBest regards,\nKMRL Branding Team`,
                                });
                              }}
                              className="h-8"
                            >
                              <Mail className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteCampaign(campaign._id)}
                              className="h-8"
                            >
                              <XCircle className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts" className="space-y-6">
            <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
              <CardHeader>
                <CardTitle>Active Alerts</CardTitle>
                <CardDescription className="text-white/60">
                  Campaigns requiring attention
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!alerts || alerts.length === 0 ? (
                  <div className="text-center py-8 text-white/60">
                    <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-400" />
                    <p>No active alerts - all campaigns on track!</p>
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert._id}
                      className="p-4 rounded-lg bg-white/5 border border-white/10 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <AlertTriangle
                            className={`h-5 w-5 mt-0.5 ${
                              alert.severity === "critical"
                                ? "text-red-400"
                                : alert.severity === "warning"
                                  ? "text-yellow-400"
                                  : "text-blue-400"
                            }`}
                          />
                          <div>
                            <h4 className="font-semibold">
                              {alert.campaignName}
                            </h4>
                            <p className="text-sm text-white/70 mt-1">
                              {alert.message}
                            </p>
                            {alert.escalatedToOCC && (
                              <Badge className="mt-2 bg-purple-500/20 text-purple-300 border-purple-500/30">
                                Escalated to OCC
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Badge
                          className={
                            alert.severity === "critical"
                              ? "bg-red-500/20 text-red-300 border-red-500/30"
                              : alert.severity === "warning"
                                ? "bg-yellow-500/20 text-yellow-300 border-yellow-500/30"
                                : "bg-blue-500/20 text-blue-300 border-blue-500/30"
                          }
                        >
                          {alert.severity}
                        </Badge>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAcknowledgeAlert(alert._id)}
                          className="bg-green-500/20 hover:bg-green-500/30 text-green-300"
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Acknowledge
                        </Button>
                        {!alert.escalatedToOCC && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedCampaign(alert.campaignId);
                              setPriorityDialogOpen(true);
                            }}
                            className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-300"
                          >
                            <ArrowUpCircle className="h-3 w-3 mr-1" />
                            Request OCC Priority
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" /> Latest Report
                  </CardTitle>
                  <CardDescription className="text-white/60">
                    {latestReport
                      ? new Date(latestReport.date).toLocaleDateString()
                      : "No report available"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {latestReport?.summary ? (
                    <div className="text-sm text-white/80 space-y-1 whitespace-pre-line">
                      {latestReport.summary}
                    </div>
                  ) : (
                    <div className="text-white/70 text-sm">
                      Generate a report to see campaign data
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      onClick={handleGenerateReport}
                      disabled={isGenerating}
                      className="flex-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/30"
                    >
                      {isGenerating ? "Generating..." : "Generate New Report"}
                    </Button>
                    <Button
                      onClick={handleDownloadReport}
                      disabled={!latestReport}
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" /> Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-white/70">Active Campaigns:</span>
                    <span className="font-semibold">
                      {campaigns?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">On Track:</span>
                    <span className="font-semibold text-green-400">
                      {campaigns?.filter((c) => c.riskLevel === "on_track")
                        .length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">At Risk:</span>
                    <span className="font-semibold text-yellow-400">
                      {campaigns?.filter((c) => c.riskLevel === "at_risk")
                        .length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/70">Critical:</span>
                    <span className="font-semibold text-red-400">
                      {campaigns?.filter((c) => c.riskLevel === "critical")
                        .length || 0}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Priority Request Dialog */}
      <Dialog open={priorityDialogOpen} onOpenChange={setPriorityDialogOpen}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Request OCC Priority</DialogTitle>
            <DialogDescription className="text-white/60">
              Request priority allocation for this campaign
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Urgency Level</Label>
              <Select
                value={priorityForm.urgency}
                onValueChange={(value) =>
                  setPriorityForm({ ...priorityForm, urgency: value })
                }
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="routine">Routine</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Reason</Label>
              <Textarea
                value={priorityForm.reason}
                onChange={(e) =>
                  setPriorityForm({ ...priorityForm, reason: e.target.value })
                }
                placeholder="Explain why this campaign needs priority..."
                className="bg-white/10 border-white/20 text-white"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPriorityDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRequestPriority}
              className="bg-orange-500/20 hover:bg-orange-500/30 text-orange-300"
            >
              <Send className="h-4 w-4 mr-2" />
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle>Email Advertiser</DialogTitle>
            <DialogDescription className="text-white/60">
              Send campaign update to advertiser
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Subject</Label>
              <Input
                value={emailForm.subject}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, subject: e.target.value })
                }
                className="bg-white/10 border-white/20 text-white"
              />
            </div>

            <div>
              <Label>Message</Label>
              <Textarea
                value={emailForm.body}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, body: e.target.value })
                }
                className="bg-white/10 border-white/20 text-white"
                rows={8}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendEmail}
              className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300"
            >
              <Mail className="h-4 w-4 mr-2" />
              Send Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
