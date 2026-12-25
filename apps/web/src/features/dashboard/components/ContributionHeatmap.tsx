import { DashboardCard } from "./DashboardCard";
export function ContributionHeatmap() {
  return (
    <DashboardCard title="Contribution Activity" action={<span className="flex gap-2 text-xs"><span className="rounded-full bg-pill px-2.5 py-1 font-semibold text-primary-strong">128 activities</span><span className="rounded-full bg-warning-soft px-2.5 py-1 font-semibold text-warning-strong">12-day streak</span></span>}>
                <p className="text-sm text-muted">Your learning, projects and open-source activity.</p>
                <div className="mt-4 grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1">
                  {Array.from({ length: 154 }).map((_, i) => {
                    const v = (i * 37) % 5;
                    return <span key={i} className={`h-3.5 w-3.5 rounded-[4px] ${["bg-surface-subtle", "bg-pill", "bg-primary/40", "bg-primary/70", "bg-primary-filled"][v]}`} />;
                  })}
                </div>
                <p className="mt-2 text-right text-xs text-muted">Less · More</p>
              </DashboardCard>
  );
}
