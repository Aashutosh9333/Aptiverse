import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { DashboardCard } from "./DashboardCard";
export function Recommended() {
  return (
    <DashboardCard title="Recommended for You" action={<Sparkles size={18} className="text-accent-purple" />}>
                <div className="space-y-3">
                  {[["TypeScript Essentials", "Learning path"], ["Build a REST API", "Project challenge"], ["Understanding React Hooks", "Learning resource"]].map(([t, s]) => (
                    <Link key={t} href="/learn" className="flex items-center gap-3 rounded-xl border border-border p-3.5 hover:border-primary/50">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-pill text-primary-strong"><BookOpen size={17} /></span>
                      <span className="flex-1"><span className="block text-sm font-semibold">{t}</span><span className="text-xs text-muted">{s}</span></span>
                      <ArrowRight size={16} className="text-muted" />
                    </Link>
                  ))}
                </div>
              </DashboardCard>
  );
}
