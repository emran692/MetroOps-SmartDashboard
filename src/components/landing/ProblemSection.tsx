import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export default function ProblemSection() {
  return (
    <div className="relative z-10 max-w-5xl mx-auto px-6 pb-32">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="relative"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 rounded-3xl blur-3xl opacity-20" />
        <div className="relative bg-white/10 backdrop-blur-xl p-12 rounded-3xl border border-white/20">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-gradient-to-r from-red-500 to-orange-500 rounded-2xl">
              <AlertTriangle className="h-8 w-8 text-white" />
            </div>
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                The Challenge
              </h3>
              <p className="text-white/70">
                Every night between 21:00-23:00 IST
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              "Allocate 25 trainsets into SERVICE, STANDBY, or IBL categories",
              "Track fitness certificates across 6 departments with expiry alerts",
              "Monitor critical job cards from IBM Maximo CMMS",
              "Balance mileage across fleet to prevent uneven component wear",
              "Meet branding SLA commitments (200 hours/month per campaign)",
              "Optimize depot bay positioning to minimize morning shunting",
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-400 mt-1 flex-shrink-0" />
                <p className="text-white/80">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
