"use client";
interface HeatCell { date: string; count: number; level: number }
interface Props {
  heat: HeatCell[];
  activeDays: number;
  longest: number;
  currentStreak: number;
  totalActivities: number;
}
const OPACITY = [0, 0.25, 0.45, 0.7, 1];
export function LearningHeatmap({ heat, activeDays, longest, currentStreak, totalActivities }: Props) {
  const months: string[] = [];
  for (let w = 0; w < 52; w += 4) {
    const cell = heat[w * 7];
    months.push(
      cell?.date
        ? new Date(`${cell.date}T12:00:00`).toLocaleDateString(undefined, { month: "short" })
        : "",
    );
  }
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-display text-lg font-bold">Learning Consistency</h2>
        <p className="text-sm text-muted">12-month daily learning activity</p></div>
        <span className="flex items-center gap-1 text-xs text-muted">Less
          {OPACITY.map((o, i) => (
            <span key={i} className="h-3 w-3 rounded-[3px]" style={i === 0 ? { background: "var(--surface-subtle)" } : { background: "var(--primary-filled)", opacity: o }} />
          ))} More</span>
      </div>
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex w-max gap-2">
          <div className="flex flex-col justify-between py-5 text-[10px] text-muted" aria-hidden="true">
            <span>Mon</span><span>Wed</span><span>Fri</span>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[10px] text-muted" aria-hidden="true">
              {months.map((m, i) => <span key={i}>{m}</span>)}
            </div>
            <div className="grid w-max grid-flow-col grid-rows-7 gap-1" role="img" aria-label="Learning consistency heatmap">
              {heat.map((cell, i) => (
                <span key={i} title={cell.date ? `${cell.date}: ${cell.count} activities` : undefined} className="h-3 w-3 rounded-[3px]"
                  style={cell.level === 0 ? { background: "var(--surface-subtle)" } : { background: "var(--primary-filled)", opacity: OPACITY[cell.level] }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div><dt className="text-xs text-muted">Active learning days</dt><dd className="font-display text-lg font-bold">{activeDays}</dd></div>
        <div><dt className="text-xs text-muted">Longest streak</dt><dd className="font-display text-lg font-bold">{longest} days</dd></div>
        <div><dt className="text-xs text-muted">Current streak</dt><dd className="font-display text-lg font-bold">{currentStreak} days</dd></div>
        <div><dt className="text-xs text-muted">Total activities (12 months)</dt><dd className="font-display text-lg font-bold">{totalActivities}</dd></div>
      </dl>
    </section>
  );
}
