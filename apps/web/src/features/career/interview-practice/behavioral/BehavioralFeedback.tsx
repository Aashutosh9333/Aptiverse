"use client";
import { useInterviewStore } from "../store/interview-ui.store";

export function BehavioralFeedback() {
  const session = useInterviewStore((s) => s.session);
  if (!session) return null;
  const q = session.questions[session.index];
  const raw = session.answers[q.id] ?? "";
  const filled = ["Situation", "Task", "Action", "Result"].filter((n) => new RegExp(`${n}: .{10,}`).test(raw)).length;
  return (
    <div className="rounded-xl bg-pill/60 p-4 text-sm text-ink">
      <p className="font-semibold">STAR completeness: {filled} of 4 sections</p>
      <p className="mt-1 text-muted">Keep the story under 2 minutes spoken. Quantify the Result and name what you learned. Simulated guidance only.</p>
    </div>
  );
}
