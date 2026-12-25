"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function UpcomingPractice() {
  const { scheduled, setFlag, mode } = useInterviewStore();
  return (
    <section className={card}>
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-display font-bold text-ink">Upcoming Practice</h3>
        <button className="text-sm font-medium text-primary" onClick={() => setFlag("calendarOpen", true)}>View Calendar</button>
      </div>
      {mode === "live" && scheduled.length === 0 ? (
        <p className="text-sm text-muted">Scheduling is not available yet — sessions you start or pause appear under Continue Your Preparation.</p>
      ) : null}
      <ul className="space-y-3">
        {scheduled.slice(0, 3).map((s) => {
          const d = new Date(`${s.date}T00:00:00`);
          return (
            <li key={s.id} className="flex gap-3">
              <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[10px] bg-pill text-primary-strong">
                <span className="text-[10px] font-bold uppercase">{d.toLocaleString("en", { month: "short" })}</span>
                <span className="font-display text-base font-bold leading-none">{d.getDate()}</span>
              </span>
              <span>
                <span className="block text-sm font-medium text-ink">{s.title}</span>
                <span className="block text-xs text-muted">{s.time} · {s.durationMin}m · {s.mode}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
