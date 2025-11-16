import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router";
import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Zap,
  Clock,
  AlertTriangle,
  Download,
} from "lucide-react";
import { useQuery, useMutation } from "@/convex/React";


export default function AnalyticsDashboard() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth", { replace: true });
    }
  }, [isLoading, isAuthenticated]);

  // Mock data for 6-month trends (in production, this would come from backend)
  const monthlyStats = [
    {
      month: "Apr",
      availability: 88,
      punctuality: 99.2,
      disruptions: 4.8,
      savings: 6.2,
    },
    {
      month: "May",
      availability: 90,
      punctuality: 99.4,
      disruptions: 3.9,
      savings: 7.1,
    },
    {
      month: "Jun",
      availability: 92,
      punctuality: 99.5,
      disruptions: 3.2,
      savings: 7.8,
    },
    {
      month: "Jul",
      availability: 94,
      punctuality: 99.6,
      disruptions: 2.5,
      savings: 8.3,
    },
    {
      month: "Aug",
      availability: 96,
      punctuality: 99.65,
      disruptions: 2.1,
      savings: 8.9,
    },
    {
      month: "Sep",
      availability: 98,
      punctuality: 99.67,
      disruptions: 1.8,
      savings: 9.2,
    },
  ];

  const dateRange = useMemo(() => {
    const sixMonthsAgo = Date.now() - 180 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    return { from: sixMonthsAgo, to: now };
  }, []);

  const kpiSummary = useQuery(api.pipeline.getKpiSummary, dateRange);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <div className="text-white">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #1e3a8a 0%, #7c3aed 25%, #db2777 50%, #dc2626 75%, #ea580c 100%)",
          }}
          animate={{
            backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/40 via-transparent to-black/40" />
        <div className="absolute inset-0 backdrop-blur-3xl" />
      </div>

      {/* Header */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="relative z-10 border-b border-white/10 bg-white/5 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">
                Historical Analytics & Trends
              </h1>
              <p className="text-xs text-white/60">
                6-Month Performance Review
              </p>
            </div>
            <Button
              variant="outline"
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              onClick={() => navigate("/dashboard")}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>
      </motion.header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Summary Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-white/60">
                Fleet Availability
              </CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                +12%
                <TrendingUp className="h-6 w-6 text-green-400" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-white/70">vs. 6 months ago</div>
              <div className="text-xs text-green-300 mt-1">Target: +10% ✓</div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-white/60">
                Punctuality
              </CardDescription>
              <CardTitle className="text-3xl">99.67%</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-white/70">Current average</div>
              <div className="text-xs text-green-300 mt-1">Target: 99.5% ✓</div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-white/60">
                Disruptions
              </CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                -58%
                <TrendingDown className="h-6 w-6 text-green-400" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-white/70">
                Unscheduled withdrawals
              </div>
              <div className="text-xs text-green-300 mt-1">Target: -50% ✓</div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-white/60">
                Total Savings
              </CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <DollarSign className="h-6 w-6" />
                43.4L
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-white/70">6-month period</div>
              <div className="text-xs text-blue-300 mt-1">
                Projected annual: ₹86.8L
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Monthly Trends */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle>6-Month Trend Analysis</CardTitle>
              <CardDescription className="text-white/60">
                Key metrics showing continuous improvement
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Availability Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">
                      Fleet Availability (%)
                    </span>
                    <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                      +10% improvement
                    </Badge>
                  </div>
                  <div className="flex items-end gap-2 h-32">
                    {monthlyStats.map((stat, i) => (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center gap-1"
                      >
                        <div
                          className="relative w-full flex flex-col justify-end"
                          style={{ height: "100px" }}
                        >
                          <div
                            className="w-full bg-gradient-to-t from-green-500 to-green-400 rounded-t transition-all duration-500"
                            style={{
                              height: `${(stat.availability / 100) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-white/60">
                          {stat.month}
                        </span>
                        <span className="text-xs text-white/80 font-medium">
                          {stat.availability}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Punctuality Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Punctuality (%)</span>
                    <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                      Consistently above target
                    </Badge>
                  </div>
                  <div className="flex items-end gap-2 h-32">
                    {monthlyStats.map((stat, i) => (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center gap-1"
                      >
                        <div
                          className="relative w-full flex flex-col justify-end"
                          style={{ height: "100px" }}
                        >
                          <div
                            className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-t transition-all duration-500"
                            style={{
                              height: `${((stat.punctuality - 99) / 1) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-white/60">
                          {stat.month}
                        </span>
                        <span className="text-xs text-white/80 font-medium">
                          {stat.punctuality}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Disruptions Trend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">
                      Disruptions (per month)
                    </span>
                    <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
                      -62% reduction
                    </Badge>
                  </div>
                  <div className="flex items-end gap-2 h-32">
                    {monthlyStats.map((stat, i) => (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center gap-1"
                      >
                        <div
                          className="relative w-full flex flex-col justify-end"
                          style={{ height: "100px" }}
                        >
                          <div
                            className="w-full bg-gradient-to-t from-amber-500 to-amber-400 rounded-t transition-all duration-500"
                            style={{
                              height: `${(stat.disruptions / 5) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-white/60">
                          {stat.month}
                        </span>
                        <span className="text-xs text-white/80 font-medium">
                          {stat.disruptions}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Cost Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white/10 backdrop-blur-xl border-white/20 text-white">
            <CardHeader>
              <CardTitle>Financial Impact Breakdown</CardTitle>
              <CardDescription className="text-white/60">
                6-month savings analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Zap className="h-5 w-5 text-green-400" />
                    <div>
                      <div className="font-medium">Maintenance Savings</div>
                      <div className="text-sm text-white/60">
                        Extended component lifecycle
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-bold text-green-300">₹38L</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-blue-400" />
                    <div>
                      <div className="font-medium">Energy Savings</div>
                      <div className="text-sm text-white/60">
                        Optimized shunting operations
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-bold text-blue-300">₹2.2L</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                    <div>
                      <div className="font-medium">Penalties Avoided</div>
                      <div className="text-sm text-white/60">
                        Branding SLA compliance
                      </div>
                    </div>
                  </div>
                  <div className="text-xl font-bold text-amber-300">₹3.2L</div>
                </div>

                <div className="border-t border-white/10 pt-4 mt-4">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-lg">
                      Total Savings (6 months)
                    </div>
                    <div className="text-2xl font-bold text-green-300">
                      ₹43.4L
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-sm text-white/60">
                    <div>Projected Annual Savings</div>
                    <div className="text-white">₹86.8L</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Export Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Button className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white">
            <Download className="h-4 w-4 mr-2" />
            Export Full Report for Board Meeting
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
