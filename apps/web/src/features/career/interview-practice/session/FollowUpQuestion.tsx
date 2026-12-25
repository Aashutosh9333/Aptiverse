"use client";
import { Sparkles } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost } from "../components/interview-ui";

export function FollowUpQuestion() {
  const { session, showFollowUp, aiStatus } = useInterviewStore();
  if (!session) return null;
  const q = session.questions[session.index];
  const shown = session.followUpsShown[q.id];
  if (session.live) return (
    <p className="rounded-xl bg-surface-subtle p-4 text-sm text-muted">
      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"><Sparkles size={13} />AI follow-ups unavailable</span>
      <span className="mt-1 block">{aiStatus?.label ?? "The AI interviewer is not available yet."} Extend your answer with an example and trade-offs instead.</span>
    </p>
  );
  if (!shown) return (
    <button className={btnGhost} onClick={() => showFollowUp(q.id)}><Sparkles size={15} />Request follow-up question</button>
  );
  return (
    <div className="rounded-xl bg-pill/60 p-4">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-strong"><Sparkles size={13} />Follow-up · simulated AI interviewer</p>
      <p className="mt-1.5 text-sm text-ink">{q.followUp}</p>
      <p className="mt-1 text-xs text-muted">Extend your answer above to cover this follow-up.</p>
    </div>
  );
}
