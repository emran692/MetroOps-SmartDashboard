import { motion } from "framer-motion";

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

export default function StatsGrid() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.8 }}
      className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-24 max-w-7xl mx-auto px-6"
    >
      {stats.map((stat, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 + index * 0.1 }}
          className="relative group"
        >
          <div
            className={`absolute inset-0 bg-gradient-to-r ${stat.gradient} rounded-2xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity`}
          />
          <div className="relative bg-white/10 backdrop-blur-xl p-6 rounded-2xl border border-white/20">
            <div
              className={`text-4xl font-bold bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent mb-2`}
            >
              {stat.value}
            </div>
            <div className="text-white/70 text-sm">{stat.label}</div>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
