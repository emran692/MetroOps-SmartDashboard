import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router";
import {
  Shield,
  Map,
  Wrench,
  Sparkles,
  SlidersHorizontal,
  Megaphone,
  BarChart3,
} from "lucide-react";

type RoleLink = {
  label: string;
  href: string;
  icon: React.ElementType;
  tone: string; // tailwind color prefix
};

const roles: Array<RoleLink> = [
  { label: "OCC Officer", href: "/roles/occ", icon: Shield, tone: "emerald" },
  { label: "Depot Supervisor", href: "/roles/depot", icon: Map, tone: "sky" },
  {
    label: "Maintenance Engineer",
    href: "/roles/maintenance",
    icon: Wrench,
    tone: "violet",
  },
  {
    label: "Cleaning Supervisor",
    href: "/roles/cleaning",
    icon: Sparkles,
    tone: "lime",
  },
  {
    label: "Fleet Planning Manager",
    href: "/roles/planning",
    icon: SlidersHorizontal,
    tone: "fuchsia",
  },
  {
    label: "Branding / Commercial",
    href: "/roles/branding",
    icon: Megaphone,
    tone: "orange",
  },
  {
    label: "Executive",
    href: "/roles/executive",
    icon: BarChart3,
    tone: "cyan",
  },
];

export default function RolesHub() {
  return (
    <section className="relative py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.3 }}
          className="mb-6 md:mb-8"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">
                Explore by Role
              </h2>
              <p className="text-sm md:text-base text-white/70">
                Jump straight into tailored workspaces across operations,
                planning, and leadership.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {roles.map(({ label, href, icon: Icon, tone }) => (
            <Card
              key={href}
              className="bg-white/10 backdrop-blur-xl border-white/20 text-white hover:bg-white/15 transition-colors"
            >
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span
                    className={`inline-flex items-center justify-center h-8 w-8 rounded-md border ${`border-${tone}-500/30`} ${`bg-${tone}-500/15`}`}
                  >
                    <Icon className={`h-4 w-4 ${`text-${tone}-300`}`} />
                  </span>
                  {label}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <Badge
                  className={`border ${`border-${tone}-500/30`} ${`text-${tone}-300`} ${`bg-${tone}-500/15`}`}
                >
                  Role
                </Badge>
                <Button
                  asChild
                  size="sm"
                  className={`border ${`border-${tone}-500/30`} ${`text-${tone}-300`} ${`bg-${tone}-500/20`} hover:${`bg-${tone}-500/30`}`}
                >
                  <Link to={href}>Open</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
