"use client";
import { useInterviewStore } from "../store/interview-ui.store";

export function InterviewRoundTracker() {
  const session = useInterviewStore((s) => s.session);
  if (!session || session.rounds.length < 2) return null;
  return (
    <ol className="mb-4 flex gap-2" aria-label="Interview rounds">
      {session.rounds.map((r, i) => (
        <li key={r} className={`flex-1 rounded-full px-3 py-1.5 text-center text-xs font-semibold ${i === session.round ? "bg-primary-filled text-white" : i < session.round ? "bg-success-soft text-success-strong" : "bg-surface-subtle text-muted"}`}>
          Round {i + 1}: {r}
        </li>
      ))}
    </ol>
  );
}
