"use client";
import { CheckCircle2 } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function StrengthsPanel() {
  const feedback = useInterviewStore((s) => s.feedback);
  return (
    <section className={card}>
      <h3 className="mb-2 font-display font-bold text-ink">Strengths</h3>
      {feedback.strengths.length === 0 ? <p className="text-sm text-muted">No strengths returned yet.</p> : null}
      <ul className="space-y-2">
        {feedback.strengths.map((s) => (
          <li key={s} className="flex gap-2 text-sm text-ink"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" />{s}</li>
        ))}
      </ul>
    </section>
  );
}
