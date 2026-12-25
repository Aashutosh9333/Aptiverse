"use client";
import { card } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";

export function UpcomingPractice() {
  const set = usePrep((s) => s.set);
  const upcoming = usePrep((s) => s.upcoming);
  const mode = usePrep((s) => s.mode);
  const recommendations = usePrep((s) => s.jobRecommendations);
  return (
    <section className={card}>
      <div className="flex justify-between">
        <h3 className="font-display font-bold text-ink">
          {mode === "live" ? "Upcoming Tasks" : "Upcoming Practice"}
        </h3>
        <button className="text-xs font-medium text-primary" onClick={() => set({ tab: "practice" })}>
          Open Interview Practice
        </button>
      </div>
      <div className="mt-3 space-y-2">
        {upcoming.length === 0 && (
          <p className="text-sm text-muted">Nothing scheduled yet.</p>
        )}
        {upcoming.map((u) => (
          <button
            key={u.title} onClick={() => set({ tab: "roadmap" })}
            className="block w-full rounded-xl border border-border p-3 text-left hover:bg-surface-subtle"
          >
            <span className="block text-sm font-semibold text-ink">{u.title}</span>
            <span className="text-xs text-muted">{u.when}</span>
          </button>
        ))}
      </div>
      {mode === "live" && recommendations.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-ink">Recommended Jobs</h4>
          <div className="mt-2 space-y-2">
            {recommendations.slice(0, 3).map((j) => (
              <div key={j.jobId} className="rounded-xl border border-border p-3 text-sm" title={j.explanation}>
                <span className="font-semibold text-ink">{j.title}</span>
                <span className="block text-xs text-muted">
                  {j.company} · {j.location} · {Math.round(j.matchScore)}% skill match
                </span>
                {j.missing.length > 0 && (
                  <span className="block text-xs text-muted">
                    Missing: {j.missing.join(", ")}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
