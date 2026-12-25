import { skills } from "../data/dashboard.mock";
import { DashboardCard, viewAll } from "./DashboardCard";
export function SkillsOverview() {
  return (
    <DashboardCard title="Skills Overview" action={viewAll("/progress", "View Skill Profile")}>
                <div className="space-y-3.5">
                  {skills.map(([name, pct], i) => (
                    <div key={name} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm">
                      <span className="font-medium">{name}</span>
                      <span className="h-2.5 rounded-full bg-border">
                        <span style={{ width: `${pct}%` }} className={`block h-2.5 rounded-full ${i === 2 ? "bg-accent-purple" : i === 3 ? "bg-success" : "bg-primary-filled"}`} />
                      </span>
                      <span className="text-right font-semibold">{pct}%</span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted">Progress based on completed lessons, exercises and project evidence.</p>
              </DashboardCard>
  );
}
