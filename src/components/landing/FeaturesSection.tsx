import { motion } from "framer-motion";
import { Shield, Zap, TrendingUp, Clock } from "lucide-react";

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

export default function FeaturesSection() {
  return (
    <div className="relative z-10 max-w-7xl mx-auto px-6 pb-32">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <h2 className="text-4xl md:text-5xl font-bold text-white text-center mb-16">
          Six Variables, One Solution
        </h2>

        <div className="grid md:grid-cols-2 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="relative group"
            >
              <div
                className={`absolute inset-0 bg-gradient-to-r ${feature.gradient} rounded-3xl blur-2xl opacity-30 group-hover:opacity-50 transition-opacity`}
              />
              <div className="relative bg-white/10 backdrop-blur-xl p-8 rounded-3xl border border-white/20 hover:border-white/40 transition-all">
                <div
                  className={`inline-flex p-3 rounded-2xl bg-gradient-to-r ${feature.gradient} mb-4`}
                >
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">
                  {feature.title}
                </h3>
                <p className="text-white/70 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
