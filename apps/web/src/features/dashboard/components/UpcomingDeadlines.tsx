import { deadlines } from "../data/dashboard.mock";
import { DashboardCard } from "./DashboardCard";
export function UpcomingDeadlines() {
  return (
    <DashboardCard title="Upcoming Deadlines">
                <div className="space-y-3">
                  {deadlines.map((d) => (
                    <article key={d.t} className="flex items-center gap-3 rounded-xl border border-border p-3">
                      <span className="rounded-lg bg-error-soft px-2 py-1.5 text-center text-[11px] font-bold leading-tight text-error-strong">{d.d}</span>
                      <div><h3 className="text-sm font-semibold">{d.t}</h3><p className="text-xs text-muted">{d.s}</p></div>
                    </article>
                  ))}
                </div>
                <button className="mt-4 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">View Calendar</button>
              </DashboardCard>
  );
}
