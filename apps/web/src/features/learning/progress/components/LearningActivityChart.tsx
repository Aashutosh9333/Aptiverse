"use client";
import type { ActivityPeriod } from "../hooks/useLearningActivity";
import type { DayHours } from "../types/progress.types";
interface Props { bars: DayHours[]; period: ActivityPeriod; onPeriod: (p: ActivityPeriod) => void; weekTotalLabel: string; dailyAverageLabel: string; goalDays: number }
export function LearningActivityChart({ bars, period, onPeriod, weekTotalLabel, dailyAverageLabel, goalDays }: Props) {
  const max = Math.max(...bars.map((b) => b.h), 1);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-display text-lg font-bold">Learning Activity</h2>
        <p className="text-sm text-muted">Your verified learning activities over the selected period.</p></div>
        <div className="flex rounded-[10px] border border-border p-1">
          {(["Daily", "Weekly", "Monthly"] as ActivityPeriod[]).map((p) => (
            <button key={p} onClick={() => onPeriod(p)} aria-pressed={period === p}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${period === p ? "bg-pill text-primary-strong" : "text-muted"}`}>{p}</button>
          ))}
        </div>
      </div>
      <div className="relative mt-6 flex h-48 items-end gap-3 border-b border-border px-2" role="img" aria-label="Learning activity bar chart">
        {bars.map((d) => (
          <div key={d.d} className="flex flex-1 flex-col items-center gap-2" title={`${d.d}: ${d.h} activities`}>
            <span className="text-xs font-semibold">{d.h}</span>
            <div className={`w-full max-w-14 rounded-t-lg ${d.h > 0 ? "bg-primary-filled" : "bg-pill"}`} style={{ height: `${(d.h / max) * 150}px` }} />
            <span className="pb-1 text-xs text-muted">{d.d}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <span>Last 7 days: <b className="text-ink">{weekTotalLabel}</b></span>
        <span>Daily average: <b className="text-ink">{dailyAverageLabel}</b></span>
        <span>Active days: <b className="text-success-strong">{goalDays} of 7 days</b></span>
      </p>
    </article>
  );
}
