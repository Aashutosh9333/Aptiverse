"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryLabel } from "../services/interview.adapters";
import { card } from "../components/interview-ui";

const demoWeeks = [{ label: "Nov 24", sessions: 2 }, { label: "Dec 1", sessions: 3 }, { label: "Dec 8", sessions: 2 }, { label: "Dec 15", sessions: 3 }, { label: "Dec 22", sessions: 2 }];
export function InterviewActivityChart() {
  const { mode, analytics } = useInterviewStore();
  const live = mode === "live";
  const bars = live
    ? (analytics?.byCategory ?? []).map((c) => ({ label: categoryLabel(c.category), sessions: c.sessions }))
    : demoWeeks;
  const max = Math.max(1, ...bars.map((w) => w.sessions));
  return (
    <section className={card}>
      <h3 className="font-display font-bold text-ink">Practice activity</h3>
      <p className="text-xs text-muted">{live ? "Sessions per category · your account" : "Sessions per week · sample data"}</p>
      {live && bars.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No sessions yet — activity will appear here as you practice.</p>
      ) : (
        <div className="mt-4 flex items-end gap-4">
          {bars.map((w) => (
            <div key={w.label} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs font-semibold text-ink">{w.sessions}</span>
              <div className="w-full max-w-12 rounded-t-lg bg-primary-filled" style={{ height: `${(w.sessions / max) * 110}px` }} />
              <span className="text-center text-[11px] text-muted">{w.label}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
