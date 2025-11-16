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
  SlidersHorizontal,
  BookMarked,
  BarChart3,
  RefreshCcw,
  Plus,
  Edit,
  XCircle,
} from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function FleetPlanningManager() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [weights, setWeights] = useState({
    service: 100,
    branding: 50,
    mileage: 30,
    risk: 40,
    shunting: 20,
  });

  const [sopRules, setSopRules] = useState<any[]>([
    {
      _id: 1,
      code: "SOP-001",
      name: "Minimum Standby Reserve",
      active: true,
      details: "Maintain at least 10% standby fleet availability.",
    },
  ]);

  const [validation, setValidation] = useState({
    isValid: true,
    errors: [],
    warnings: [],
    totalWeight: 240,
  });

  const [impactPreview, setImpactPreview] = useState<any>({
    currentAllocation: { service: 50, standby: 10, ibl: 40 },
    projectedAllocation: { service: 55, standby: 9, ibl: 36 },
    impact: "Slight improvement in service coverage.",
  });

  const [openDialog, setOpenDialog] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);
  const [ruleForm, setRuleForm] = useState({
    code: "",
    name: "",
    details: "",
    active: true,
  });

  const handleSaveWeights = async () => {
    toast.success("Optimization weights saved locally!");
  };

  const handleAddOrEditRule = () => {
    if (editingRule) {
      setSopRules((prev) =>
        prev.map((r) => (r.code === ruleForm.code ? ruleForm : r))
      );
      toast.success("SOP rule updated!");
    } else {
      setSopRules((prev) => [...prev, { ...ruleForm, _id: Date.now() }]);
      toast.success("New SOP rule added!");
    }
    setOpenDialog(false);
  };

  const handleToggleRule = (rule: any) => {
    setSopRules((prev) =>
      prev.map((r) =>
        r.code === rule.code ? { ...r, active: !r.active } : r
      )
    );
  };

  const handleScenarioTest = async () => {
    toast.info("Running mock scenario test...");
    setTimeout(() => {
      toast.success("Scenario completed successfully!");
    }, 1500);
  };

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Fleet Planning Manager</h1>
        <Button onClick={() => navigate(-1)} variant="outline">
          Go Back
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Optimization Weights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal /> Optimization Weights
            </CardTitle>
            <CardDescription>Adjust and save fleet weight parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(weights).map((key) => (
              <div key={key} className="flex justify-between items-center">
                <Label className="capitalize">{key}</Label>
                <Input
                  type="number"
                  value={weights[key as keyof typeof weights]}
                  onChange={(e) =>
                    setWeights({ ...weights, [key]: Number(e.target.value) })
                  }
                  className="w-24"
                />
              </div>
            ))}
            <div className="text-sm text-gray-500">
              Total Weight: {totalWeight}%
            </div>
            <Button onClick={handleSaveWeights} className="w-full">
              <RefreshCcw className="mr-2 h-4 w-4" /> Save Weights
            </Button>
          </CardContent>
        </Card>

        {/* SOP Rules */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookMarked /> SOP Rules
            </CardTitle>
            <CardDescription>Manage Standard Operating Procedures</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sopRules.map((rule) => (
                  <TableRow key={rule._id}>
                    <TableCell>{rule.code}</TableCell>
                    <TableCell>{rule.name}</TableCell>
                    <TableCell>
                      <Badge variant={rule.active ? "default" : "secondary"}>
                        {rule.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => {
                          setEditingRule(rule);
                          setRuleForm(rule);
                          setOpenDialog(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleToggleRule(rule)}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Button
              onClick={() => {
                setEditingRule(null);
                setRuleForm({
                  code: "",
                  name: "",
                  details: "",
                  active: true,
                });
                setOpenDialog(true);
              }}
              className="w-full"
            >
              <Plus className="mr-2 h-4 w-4" /> Add Rule
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Scenario Testing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 /> Scenario Testing
          </CardTitle>
          <CardDescription>
            Run a mock test to evaluate optimization performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleScenarioTest} className="w-full">
            Run Scenario Test
          </Button>
        </CardContent>
      </Card>

      {/* Add/Edit Rule Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRule ? "Edit Rule" : "Add New Rule"}
            </DialogTitle>
            <DialogDescription>
              Enter details for this SOP rule.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>Code</Label>
              <Input
                value={ruleForm.code}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, code: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input
                value={ruleForm.name}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, name: e.target.value })
                }
              />
            </div>
            <div>
              <Label>Details</Label>
              <Textarea
                value={ruleForm.details}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, details: e.target.value })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Active</Label>
              <Switch
                checked={ruleForm.active}
                onCheckedChange={(val) =>
                  setRuleForm({ ...ruleForm, active: val })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button onClick={handleAddOrEditRule}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
