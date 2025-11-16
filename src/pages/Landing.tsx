import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router";
import {
  Train,
  Zap,
  Shield,
  TrendingUp,
  Clock,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import NavBar from "@/components/landing/NavBar";
import Hero from "@/components/landing/Hero";
import StatsGrid from "@/components/landing/StatsGrid";
import FeaturesSection from "@/components/landing/FeaturesSection";
import ProblemSection from "@/components/landing/ProblemSection";
import OperationalFlowSection from "@/components/landing/OperationalFlowSection";
import CTASection from "@/components/landing/CTASection";
import RolesHub from "@/components/landing/RolesHub";

export default function Landing() {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      icon: Shield,
      title: "Safety First",
      description: "Automated fitness certificate tracking with expiry alerts",
      gradient: "from-red-500 via-pink-500 to-purple-500",
    },
    {
      icon: Zap,
      title: "Real-Time Optimization",
      description: "AI-powered trainset allocation in under 5 minutes",
      gradient: "from-yellow-500 via-orange-500 to-red-500",
    },
    {
      icon: TrendingUp,
      title: "Fleet Utilization",
      description: "Maximize service hours while balancing component wear",
      gradient: "from-green-500 via-teal-500 to-blue-500",
    },
    {
      icon: Clock,
      title: "Predictive Maintenance",
      description: "ML-based job completion and failure prediction",
      gradient: "from-blue-500 via-indigo-500 to-purple-500",
    },
  ];

  const stats = [
    {
      value: "99.5%",
      label: "Punctuality Target",
      gradient: "from-emerald-400 to-cyan-400",
    },
    {
      value: "40+",
      label: "Trainsets by 2027",
      gradient: "from-violet-400 to-fuchsia-400",
    },
    {
      value: "<5min",
      label: "Decision Time",
      gradient: "from-orange-400 to-rose-400",
    },
    {
      value: "₹5Cr+",
      label: "Annual Savings",
      gradient: "from-blue-400 to-indigo-400",
    },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated Gradient Mesh Background */}
      <div className="fixed inset-0 -z-10">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)",
          }}
          animate={{
            backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-transparent to-blue-900/30" />
        <div className="absolute inset-0 backdrop-blur-3xl" />
      </div>

      {/* Navigation */}
      <NavBar
        isLoading={isLoading}
        isAuthenticated={isAuthenticated}
        onCtaClick={() => navigate(isAuthenticated ? "/dashboard" : "/auth")}
      />

      {/* Hero */}
      <Hero
        isAuthenticated={isAuthenticated}
        onPrimaryClick={() =>
          navigate(isAuthenticated ? "/dashboard" : "/auth")
        }
      />

      {/* Stats */}
      <StatsGrid />

      {/* Features */}
      <FeaturesSection />

      {/* Problem Statement */}
      <ProblemSection />

      {/* Operational Flow */}
      <OperationalFlowSection />

      {/* Roles Hub */}
      <RolesHub />

      {/* CTA Section */}
      <CTASection
        isAuthenticated={isAuthenticated}
        onPrimaryClick={() =>
          navigate(isAuthenticated ? "/dashboard" : "/auth")
        }
      />
    </div>
  );
}
