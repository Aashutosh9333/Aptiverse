"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

const levels = [0, 1, 0, 2, 1, 0, 0, 2, 3, 1, 0, 2, 0, 1, 3, 2, 1, 0, 2, 3, 2, 1, 0, 0, 2, 3, 2, 1];
const shades = ["bg-surface-subtle", "bg-pill", "bg-primary/50", "bg-primary-filled"];
export function PracticeHeatmap() {
  const { mode, analytics, summaries } = useInterviewStore();
  if (mode === "live") {
    // Derive a real last-28-days grid from session start dates.
    const counts = new Array<number>(28).fill(0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (const s of summaries) {
      const iso = s.startedAt ?? s.createdAt ?? s.submittedAt;
      if (!iso) continue;
      const d = new Date(iso); d.setHours(0, 0, 0, 0);
      const diff = Math.round((today.getTime() - d.getTime()) / 86_400_000);
      if (diff >= 0 && diff < 28) counts[27 - diff] += 1;
    }
    const liveLevels = counts.map((c) => Math.min(3, c));
    return (
      <section className={card}>
        <h3 className="font-display font-bold text-ink">Practice consistency</h3>
        <p className="text-xs text-muted">
          Last 4 weeks · darker = more sessions that day
          {analytics ? ` · ${analytics.started} started, ${analytics.completed} completed overall` : ""}
        </p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {liveLevels.map((l, i) => (
            <span key={i} title={`${counts[i]} session${counts[i] === 1 ? "" : "s"}`}
              className={`aspect-square rounded ${shades[l]}`} />
          ))}
        </div>
        {analytics?.note ? <p className="mt-3 text-xs text-muted">{analytics.note}</p> : null}
      </section>
    );
  }
  return (
    <section className={card}>
      <h3 className="font-display font-bold text-ink">Practice consistency</h3>
      <p className="text-xs text-muted">Last 4 weeks · darker = more practice that day (sample)</p>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {levels.map((l, i) => <span key={i} title={`Day ${i + 1}: level ${l}`} className={`aspect-square rounded ${shades[l]}`} />)}
      </div>
    </section>
  );
}
