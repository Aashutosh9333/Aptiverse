"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, card } from "../components/interview-ui";

export function ActiveQuestion() {
  const session = useInterviewStore((s) => s.session);
  if (!session) return null;
  const q = session.questions[session.index];
  return (
    <section className={card}>
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        Question {session.index + 1} of {session.questions.length} <Badge>{q.topic}</Badge><Badge>{q.difficulty}</Badge>
        {q.kind ? <Badge>{q.kind}</Badge> : null}
        {session.marked?.[q.id] ? <Badge tone="warning">Marked for review</Badge> : null}
      </p>
      <h3 className="mt-2 font-display text-lg font-bold text-ink">{q.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink">{q.prompt}</p>
    </section>
  );
}
