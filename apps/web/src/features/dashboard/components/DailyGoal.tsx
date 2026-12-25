import { Target } from "lucide-react";
import { DashboardCard } from "./DashboardCard";
export function DailyGoal() {
  return (
    <DashboardCard title="Daily Goal">
                <div className="flex items-center gap-5">
                  <div className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: "conic-gradient(var(--primary-filled) 75%, var(--border) 0)" }}>
                    <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-surface font-display text-lg font-bold">75%</div>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 font-display font-bold"><Target size={17} className="text-primary" />90 / 120 minutes</p>
                    <p className="mt-1 text-sm text-muted">Just 30 minutes to reach today&apos;s goal.</p>
                  </div>
                </div>
                <div className="mt-4 flex justify-between text-sm"><span className="text-muted">Goal: 2 hours per day</span><button className="font-semibold text-primary">Edit Goal</button></div>
              </DashboardCard>
  );
}
