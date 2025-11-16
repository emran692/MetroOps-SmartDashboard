import { Button } from "@/components/ui/button";
import { Train, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

type NavBarProps = {
  isLoading: boolean;
  isAuthenticated: boolean;
  onCtaClick: () => void;
};

export default function NavBar({
  isLoading,
  isAuthenticated,
  onCtaClick,
}: NavBarProps) {
  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="relative z-10 px-6 py-4"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-lg blur-lg opacity-75" />
            <div className="relative bg-white/10 backdrop-blur-xl p-2 rounded-lg border border-white/20">
              <Train className="h-6 w-6 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              KMRL-RISE
            </h1>
            <p className="text-xs text-white/70">
              Railway Intelligent Scheduling Engine
            </p>
          </div>
        </div>

        {!isLoading && (
          <Button
            onClick={onCtaClick}
            className="bg-white/10 backdrop-blur-xl border border-white/20 text-white hover:bg-white/20"
          >
            {isAuthenticated ? "Dashboard" : "Get Started"}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    </motion.nav>
  );
}
