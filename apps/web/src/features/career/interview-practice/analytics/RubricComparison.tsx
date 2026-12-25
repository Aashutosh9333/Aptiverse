"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryLabel } from "../services/interview.adapters";
import { card, ProgressBar } from "../components/interview-ui";

const demoRows = [
  { name: "Technical Accuracy", first: 68, latest: 86 }, { name: "Conceptual Understanding", first: 66, latest: 84 },
  { name: "Problem-Solving Reasoning", first: 62, latest: 80 }, { name: "Answer Structure", first: 60, latest: 78 },
  { name: "Technical Communication", first: 64, latest: 82 },
];
export function RubricComparison() {
  const { mode, analytics, feedback } = useInterviewStore();
  if (mode === "live") {
    const criteria = feedback.criteria;
    const categories = analytics?.byCategory ?? [];
    return (
      <section className={`${card} space-y-4`}>
        <h3 className="font-display font-bold text-ink">{criteria.length ? "Latest evaluation rubric" : "Category averages"}</h3>
        <p className="text-xs text-muted">
          {criteria.length
            ? `Criteria from your most recently viewed evaluation (${feedback.sessionId}).`
            : "Average evaluated score per category from your account."}
        </p>
        {criteria.length ? criteria.map((c) => (
          <div key={c.name} className="space-y-1">
            <p className="flex justify-between text-sm"><span className="text-ink">{c.name}</span><span className="text-muted">weight {c.weight ?? "—"} · <strong className="text-success-strong">{c.score ?? "Ungraded"}</strong></span></p>
            <ProgressBar value={c.score ?? 0} />
          </div>
        )) : categories.length ? categories.map((c) => (
          <div key={c.category} className="space-y-1">
            <p className="flex justify-between text-sm"><span className="text-ink">{categoryLabel(c.category)}</span><span className="text-muted">{c.sessions} sessions · <strong className="text-success-strong">{c.averageScore != null ? Math.round(c.averageScore) : "—"}</strong></span></p>
            <ProgressBar value={c.averageScore ?? 0} />
          </div>
        )) : <p className="text-sm text-muted">No evaluated sessions yet.</p>}
      </section>
    );
  }
  return (
    <section className={`${card} space-y-4`}>
      <h3 className="font-display font-bold text-ink">Rubric improvement</h3>
      <p className="text-xs text-muted">First rated session vs latest (INT-2026-012), same rubric version.</p>
      {demoRows.map((r) => (
        <div key={r.name} className="space-y-1">
          <p className="flex justify-between text-sm"><span className="text-ink">{r.name}</span><span className="text-muted">{r.first} → <strong className="text-success-strong">{r.latest}</strong></span></p>
          <ProgressBar value={r.latest} />
        </div>
      ))}
    </section>
  );
}
