import { motion } from "framer-motion";
import {
  Clock,
  Zap,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Train,
} from "lucide-react";

export default function OperationalFlowSection() {
  return (
    <div className="relative z-10 max-w-6xl mx-auto px-6 pb-32">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
        className="relative"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 rounded-3xl blur-3xl opacity-20" />
        <div className="relative bg-white/10 backdrop-blur-xl p-10 rounded-3xl border border-white/20">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">
                What the System Actually Does
              </h3>
              <p className="text-white/70">
                A clear, step-by-step view of the nightly pipeline from 21:00 to
                allocation decisions.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Step
              icon={<Clock className="h-5 w-5 text-blue-300" />}
              title="21:00 — Automatic Trigger"
              desc="Cron starts the nightly allocation pipeline. No manual steps required."
              bullets={[
                "Background job kicks off",
                'Dashboard shows status as "In Progress"',
              ]}
            />
            <Step
              icon={<Zap className="h-5 w-5 text-cyan-300" />}
              title="21:05 — Data Ingestion & Validation"
              desc="Parallel fetch from Maximo, CBTC mileage, certificate systems, branding, cleaning roster, depot map."
              bullets={[
                "Validate completeness and flag expired/critical items",
                "Graceful fallbacks for partial/unavailable feeds",
              ]}
            />
            <Step
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-300" />}
              title="21:10 — Unified Train Profiles"
              desc="Merge all sources into a single, explainable profile per trainset."
              bullets={[
                "Fitness status, job-cards, mileage, branding urgency",
                "Cleaning status and current depot position",
              ]}
            />
            <Step
              icon={<AlertTriangle className="h-5 w-5 text-amber-300" />}
              title="21:15 — SOP Rule Checks"
              desc="Enforce hard constraints automatically; mark IBL-required trainsets."
              bullets={[
                "Expired certificate → IBL",
                "Open critical job-card → IBL",
                "Branded trains get soft preference for service",
              ]}
            />
            <Step
              icon={<Zap className="h-5 w-5 text-fuchsia-300" />}
              title="21:20 — ML Predictions"
              desc="Predict failure risk, job completion times, branding SLA risk; surface explainability."
              bullets={[
                "Prioritize reliable, low-risk trainsets",
                "Escalate urgent branding obligations",
              ]}
            />
            <Step
              icon={<TrendingUp className="h-5 w-5 text-purple-300" />}
              title="21:25 — Optimization & Allocation"
              desc="Solve for SERVICE, STANDBY, and IBL assignments under constraints and business objectives."
              bullets={[
                "Hard constraints: safety, bay limits, minimum service/standby counts",
                "Soft objectives: branding, mileage balance, risk avoidance, reduced shunting",
              ]}
            />
          </div>

          <div className="mt-8 bg-white/5 rounded-2xl border border-white/10 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Train className="h-5 w-5 text-cyan-300" />
              <span className="text-white/80 font-medium">
                Outcome — Explainable Decisions
              </span>
            </div>
            <p className="text-white/70 text-sm">
              The system writes induction decisions with reasoning, updates the
              dashboard metrics, and records an audit trail. OCC can review,
              adjust, and approve quickly.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Step({
  icon,
  title,
  desc,
  bullets,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  bullets: string[];
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-white/5 rounded-2xl border border-white/10 p-5"
    >
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-white/80 font-medium">{title}</span>
      </div>
      <p className="text-white/70 text-sm">{desc}</p>
      <ul className="mt-3 text-white/70 text-sm list-disc pl-5 space-y-1">
        {bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
    </motion.div>
  );
}
