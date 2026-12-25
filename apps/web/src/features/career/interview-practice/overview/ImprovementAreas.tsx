"use client";
import { focusAreas } from "../data/interview.mock";
import { useInterviewStore, defaultConfig } from "../store/interview-ui.store";
import { categoryLabel, recommendationType, typeForCategory } from "../services/interview.adapters";
import { card } from "../components/interview-ui";

export function ImprovementAreas() {
  const { startSession, checklist, toggleChecklist, mode, recommendations, analytics } = useInterviewStore();
  if (mode === "live") {
    const weakest = [...(analytics?.byCategory ?? [])]
      .filter((c) => c.averageScore != null)
      .sort((a, b) => (a.averageScore ?? 0) - (b.averageScore ?? 0))
      .slice(0, 4);
    return (
      <>
        <section className={card}>
          <h3 className="mb-3 font-display font-bold text-ink">Focus Areas</h3>
          {weakest.length === 0 && recommendations.length === 0 ? (
            <p className="text-sm text-muted">Complete an evaluated session and your weakest categories will appear here.</p>
          ) : (
            <ul className="divide-y divide-border">
              {weakest.map((c) => (
                <li key={c.category} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-sm text-ink">
                    {categoryLabel(c.category)}
                    <span className="block text-xs text-muted">Average {Math.round(c.averageScore ?? 0)}/100 · {c.sessions} sessions</span>
                  </span>
                  <button className="shrink-0 text-sm font-medium text-primary"
                    onClick={() => startSession({ ...defaultConfig, type: typeForCategory(c.category), mode: "Self-paced", category: c.category })}>
                    Practice
                  </button>
                </li>
              ))}
              {weakest.length === 0 ? recommendations.slice(0, 4).map((r) => (
                <li key={r.title} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-sm text-ink">{r.title}</span>
                  <button className="shrink-0 text-sm font-medium text-primary"
                    onClick={() => startSession({ ...defaultConfig, type: recommendationType(r.kind, r.title), mode: "Self-paced" })}>
                    Practice
                  </button>
                </li>
              )) : null}
            </ul>
          )}
        </section>
        <section className={card}>
          <h3 className="mb-3 font-display font-bold text-ink">Recommended Next Steps</h3>
          {recommendations.length === 0 ? (
            <p className="text-sm text-muted">No recommendations yet — they are generated from your real practice history.</p>
          ) : (
            <ul className="space-y-2.5">
              {recommendations.map((r) => (
                <li key={r.title} className="text-sm">
                  <span className="font-medium text-ink">{r.title}</span>
                  {r.explanation ? <span className="block text-xs text-muted">{r.explanation}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </>
    );
  }
  return (
    <>
      <section className={card}>
        <h3 className="mb-3 font-display font-bold text-ink">Focus Areas</h3>
        <ul className="divide-y divide-border">
          {focusAreas.map((f) => (
            <li key={f.label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-sm text-ink">{f.label}</span>
              <button className="shrink-0 text-sm font-medium text-primary" onClick={() => startSession({ ...defaultConfig, type: f.type })}>{f.action}</button>
            </li>
          ))}
        </ul>
      </section>
      <section className={card}>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-display font-bold text-ink">Interview Preparation Checklist</h3>
          <span className="text-xs text-primary">View Career Preparation</span>
        </div>
        <ul className="space-y-2.5">
          {checklist.map((c) => (
            <li key={c.id} className="flex items-start gap-2.5">
              <input type="checkbox" checked={c.done} onChange={() => toggleChecklist(c.id)} className="mt-0.5 h-4 w-4 accent-[var(--primary-filled)]" aria-label={c.label} />
              <span className={`flex-1 text-sm ${c.done ? "text-muted line-through" : "text-ink"}`}>{c.label}</span>
              <span className={`text-xs font-medium ${c.status === "Completed" ? "text-success-strong" : c.status === "In Progress" ? "text-primary" : "text-muted"}`}>{c.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
