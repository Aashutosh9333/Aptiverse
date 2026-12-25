"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function PracticeRatingCard() {
  const feedback = useInterviewStore((s) => s.feedback);
  const graded = feedback.criteria.filter((c) => c.score != null);
  const avg = feedback.overallScore
    ?? (graded.length
      ? Math.round(graded.reduce((a, c) => a + (c.score ?? 0), 0) / graded.length)
      : null);
  const r = 52, circ = 2 * Math.PI * r;
  return (
    <section className={`${card} text-center`}>
      <h3 className="font-display font-bold text-ink">Practice rating</h3>
      <svg viewBox="0 0 140 140" className="mx-auto mt-3 h-36 w-36" role="img" aria-label={avg != null ? `Practice rating ${avg} of 100` : "Practice rating pending"}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--surface-subtle)" strokeWidth="12" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--primary-filled)" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={circ - ((avg ?? 0) / 100) * circ} transform="rotate(-90 70 70)" />
        <text x="70" y="76" textAnchor="middle" fontSize="28" fontWeight="800" fill="var(--ink)">{avg ?? "—"}</text>
        <text x="70" y="94" textAnchor="middle" fontSize="11" fill="var(--muted)">/ 100</text>
      </svg>
      <p className="text-xs text-muted">
        {avg == null
          ? `Evaluation ${feedback.evaluationStatus?.toLowerCase() ?? "pending"} — no score has been returned by the server yet.`
          : "Practice ratings are not professional certifications or hiring predictions."}
        {feedback.coverage != null ? ` Answer coverage ${feedback.coverage}%.` : ""}
      </p>
    </section>
  );
}
