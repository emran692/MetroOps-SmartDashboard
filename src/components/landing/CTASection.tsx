import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Train } from "lucide-react";

type CTASectionProps = {
  isAuthenticated: boolean;
  onPrimaryClick: () => void;
};

export default function CTASection({
  isAuthenticated,
  onPrimaryClick,
}: CTASectionProps) {
  return (
    <div className="relative z-10 max-w-4xl mx-auto px-6 pb-32">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="relative"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 rounded-3xl blur-3xl opacity-30" />
        <div className="relative bg-white/10 backdrop-blur-xl p-12 rounded-3xl border border-white/20 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Transform Your Fleet?
          </h2>
          <p className="text-xl text-white/70 mb-8">
            Join KMRL in revolutionizing metro operations with AI-powered
            scheduling
          </p>
          <Button
            size="lg"
            onClick={onPrimaryClick}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 hover:from-purple-600 hover:to-pink-600 shadow-2xl shadow-purple-500/50"
          >
            <Train className="mr-2 h-5 w-5" />
            {isAuthenticated ? "Open Dashboard" : "Get Started Now"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
