"use client";
import { TrendingUp } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function ImprovementPanel() {
  const feedback = useInterviewStore((s) => s.feedback);
  return (
    <section className={card}>
      <h3 className="mb-2 font-display font-bold text-ink">Improvement areas</h3>
      {feedback.improvements.length === 0 ? <p className="text-sm text-muted">No improvement areas returned yet.</p> : null}
      <ul className="space-y-2">
        {feedback.improvements.map((s) => (
          <li key={s} className="flex gap-2 text-sm text-ink"><TrendingUp size={16} className="mt-0.5 shrink-0 text-warning" />{s}</li>
        ))}
      </ul>
    </section>
  );
}
