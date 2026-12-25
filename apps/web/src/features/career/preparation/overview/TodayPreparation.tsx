"use client";
import { btnPrimary, card } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
import { usePreparationTasks } from "../hooks/usePreparationTasks";
import { todayAbbrev } from "../services/career.adapters";

export function TodayPreparation() {
  const { tasks, toggleTask, live } = usePreparationTasks();
  const set = usePrep((s) => s.set);
  const todayName = live ? todayAbbrev() : "Thu";
  const dueToday = tasks.filter((t) => t.day === todayName);
  // Live: fall back to the next open tasks when nothing is due today.
  const today = dueToday.length
    ? dueToday
    : live ? tasks.filter((t) => !t.done).slice(0, 5) : dueToday;
  const done = today.filter((t) => t.done).length;
  const mins = today.filter((t) => t.done).reduce((a, t) => a + t.minutes, 0);
  const dateLabel = live
    ? new Date().toLocaleDateString(undefined, {
        weekday: "long", month: "long", day: "numeric",
      })
    : "Thursday, December 24";
  return (
    <section className={card}>
      <h3 className="font-display text-lg font-bold text-ink">Today&apos;s Preparation</h3>
      <p className="text-xs text-muted">
        {dateLabel} · {done} of {today.length} completed
        {live ? "" : ` · Daily goal: 3h · Recorded: ${Math.floor(mins / 60)}h ${mins % 60}m`}
      </p>
      <div className="mt-3 space-y-2">
        {today.length === 0 && (
          <p className="text-sm text-muted">No tasks scheduled. Add one from the roadmap.</p>
        )}
        {today.map((t) => (
          <label key={t.id} className="flex cursor-pointer gap-2 rounded-xl border border-border p-3 text-sm">
            <input
              type="checkbox" checked={t.done}
              onChange={() => toggleTask(t.id)}
              className="mt-0.5 accent-[var(--primary-filled)]"
            />
            <span>
              <span className={t.done ? "text-muted line-through" : "font-medium text-ink"}>
                {t.title}
              </span>
              <span className="block text-xs text-muted">
                {t.minutes ? `${t.minutes}m · ` : ""}{t.area}
              </span>
            </span>
          </label>
        ))}
      </div>
      <button className={btnPrimary + " mt-3 w-full justify-center"} onClick={() => set({ tab: "roadmap" })}>
        ▶ Start Next Task
      </button>
    </section>
  );
}
