"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { scoreAnswer } from "../utils/interview.utils";
import { Badge, ProgressBar } from "../components/interview-ui";

export function TechnicalAnswerReview() {
  const { session, aiStatus } = useInterviewStore();
  if (!session || session.config.feedbackMode !== "After each question") return null;
  const q = session.questions[session.index];
  const answer = session.answers[q.id] ?? "";
  if (!answer.trim()) return null;
  if (session.live) return (
    <div className="rounded-xl bg-surface-subtle p-4">
      <p className="text-sm font-semibold text-ink">Instant feedback unavailable</p>
      <p className="mt-1 text-sm text-muted">
        {aiStatus?.label ?? "AI feedback is not available yet."} Your answer is autosaved;
        criterion scores arrive with the server evaluation after you submit.
      </p>
    </div>
  );
  const score = scoreAnswer(answer, q.modelPoints);
  return (
    <div className="rounded-xl bg-success-soft p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-success-strong">Instant practice feedback <Badge tone="success">{score}/100</Badge></p>
      <div className="mt-2"><ProgressBar value={score} /></div>
      <p className="mt-2 text-sm text-ink">Strong answers cover: {q.modelPoints.join(", ")}. Simulated rubric — not a hiring prediction.</p>
    </div>
  );
}
