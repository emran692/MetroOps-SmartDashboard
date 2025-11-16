import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type HeroProps = {
  isAuthenticated: boolean;
  onPrimaryClick: () => void;
};

export default function Hero({ isAuthenticated, onPrimaryClick }: HeroProps) {
  const [isDemoOpen, setIsDemoOpen] = useState(false);

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-block mb-6"
        >
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-full blur-2xl opacity-50" />
            <div className="relative bg-white/10 backdrop-blur-xl px-6 py-2 rounded-full border border-white/20">
              <span className="text-white font-medium">
                Kochi Metro Rail Limited
              </span>
            </div>
          </div>
        </motion.div>

        <h1 className="text-6xl md:text-7xl font-bold text-white mb-6 tracking-tight">
          Transform Fleet
          <br />
          <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent">
            Management
          </span>
        </h1>

        <p className="text-xl text-white/80 mb-12 max-w-3xl mx-auto leading-relaxed">
          AI-powered trainset allocation system that optimizes nightly induction
          decisions, balances fleet utilization, and ensures 99.5% punctuality
          across 40+ trainsets.
        </p>

        <div className="flex flex-wrap gap-4 justify-center">
          <Button
            size="lg"
            onClick={onPrimaryClick}
            className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white border-0 hover:from-cyan-600 hover:to-blue-600 shadow-2xl shadow-blue-500/50"
          >
            <Zap className="mr-2 h-5 w-5" />
            {isAuthenticated ? "Open Dashboard" : "Start Free Trial"}
          </Button>

          <Dialog open={isDemoOpen} onOpenChange={setIsDemoOpen}>
            <DialogTrigger asChild>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 backdrop-blur-xl border-white/20 text-white hover:bg-white/20"
                onClick={() => setIsDemoOpen(true)}
              >
                Watch Demo
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white/10 backdrop-blur-xl border-white/20 max-w-3xl">
              <DialogHeader>
                <DialogTitle className="text-white">KMRL-RISE Demo</DialogTitle>
              </DialogHeader>
              <div className="aspect-video w-full overflow-hidden rounded-lg border border-white/20">
                <iframe
                  className="w-full h-full"
                  src="https://www.youtube.com/embed/dQw4w9WgXcQ"
                  title="KMRL-RISE Demo"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>
    </div>
  );
}
