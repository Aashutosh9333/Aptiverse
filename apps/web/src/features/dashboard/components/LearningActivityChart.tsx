import { DashboardCard } from "./DashboardCard";
export function LearningActivityChart() {
  return (
    <DashboardCard title="Learning Activity" action={<span className="rounded-lg bg-surface-subtle px-2 py-1 text-xs font-semibold">Week · Month · Year</span>}>
                <p className="text-sm text-muted">Track your consistency and learning time.</p>
                <p className="mt-3"><b className="font-display text-xl">17h</b> <span className="text-sm text-muted">Total learning time</span>
                  <b className="ml-6 font-display text-xl">2.4h</b> <span className="text-sm text-muted">Daily average</span></p>
                <div className="mt-5 flex h-36 items-end gap-3 border-b border-border pb-0">
                  {[70, 88, 82, 48, 90, 72, 34].map((h, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-2">
                      <div style={{ height: `${h}%` }} className="w-full max-w-14 rounded-t-md bg-primary-filled" />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-3 text-center text-xs text-muted">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="flex-1">{d}</span>)}
                </div>
              </DashboardCard>
  );
}
