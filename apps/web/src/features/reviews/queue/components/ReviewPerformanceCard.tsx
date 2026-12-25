"use client";
interface Props {
  completedThisMonth: number;
  avgReviewTime: string;
  myActive: number;
  returnedForRevision: number;
  weekly: { date: string; completed: number }[];
}
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function ReviewPerformanceCard({ completedThisMonth, avgReviewTime, myActive, returnedForRevision, weekly }: Props) {
  const stats: [string, string][] = [
    ["Completed this month", String(completedThisMonth)],
    ["Avg. review time", avgReviewTime],
    ["Active assignments", String(myActive)],
    ["Returned for revision", String(returnedForRevision)],
  ];
  const max = Math.max(1, ...weekly.map((d) => d.completed));
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold">Review Performance</h2>
        <span className="text-xs text-muted">Last 7 days</span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface-subtle p-3">
            <p className="text-[11px] text-muted">{k}</p>
            <p className="mt-1 font-display text-lg font-bold">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs font-medium text-muted">Weekly Review Activity (completed decisions)</p>
      <div className="mt-2 flex h-24 items-end gap-3">
        {weekly.map((d) => {
          const label = DAY_LABELS[new Date(`${d.date}T00:00:00Z`).getUTCDay()];
          return (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1" title={`${d.date}: ${d.completed} completed`}>
              <div className="w-full rounded-t-md bg-pill" style={{ height: `${Math.max(4, (d.completed / max) * 100)}%` }} />
              <span className="text-[11px] text-muted">{label}</span>
            </div>
          );
        })}
      </div>
      {weekly.every((d) => d.completed === 0) ? (
        <p className="mt-2 text-xs text-muted">No completed reviews in the last 7 days yet.</p>
      ) : null}
    </article>
  );
}
