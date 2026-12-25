"use client";
import { useInterviewStore } from "../store/interview-ui.store";

export function InterviewConversation() {
  const session = useInterviewStore((s) => s.session);
  if (!session) return null;
  const done = session.questions.slice(0, session.index);
  if (done.length === 0) return <p className="text-sm text-muted">Your answered questions will appear here as a conversation transcript.</p>;
  return (
    <ol className="space-y-3">
      {done.map((q) => (
        <li key={q.id} className="rounded-xl bg-surface-subtle p-3">
          <p className="text-xs font-semibold text-muted">Interviewer · {q.topic}</p>
          <p className="text-sm font-medium text-ink">{q.title}</p>
          <p className="mt-1.5 text-xs font-semibold text-muted">You</p>
          <p className="text-sm text-ink">{session.answers[q.id]?.trim() || "(skipped)"}</p>
        </li>
      ))}
    </ol>
  );
}
