"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { usePracticeMutations } from "../hooks/useInterview";
import { peerFeedbackSchema } from "../validation/interview.schema";
import { btnPrimary, card, input, label } from "../components/interview-ui";

export function PeerFeedbackForm() {
  const { showToast, mode, session, history } = useInterviewStore();
  const { peerFeedback } = usePracticeMutations();
  const [rating, setRating] = useState(4);
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    const parsed = peerFeedbackSchema.safeParse({ rating, strengths, improvements });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Complete the feedback."); return; }
    setError("");
    if (mode !== "live") { showToast("Peer feedback submitted (simulated). Thank you!"); return; }
    const sessionId = session?.live ? session.id : history.find((s) => s.status === "Completed")?.id ?? history[0]?.id;
    if (!sessionId) { setError("No session to attach feedback to yet — complete a session first."); return; }
    peerFeedback.mutate(
      { sessionId, strengths, improvements, note: `Peer rating ${rating}/5` },
      { onSuccess: () => { setStrengths(""); setImprovements(""); } },
    );
  };
  return (
    <section className={`${card} space-y-4`}>
      <h4 className="font-display font-bold text-ink">Peer feedback</h4>
      {mode === "live" ? <p className="text-xs text-muted">Human/peer feedback is saved to the session on the server.</p> : null}
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)}
            className={n <= rating ? "text-warning" : "text-muted"}><Star size={22} fill={n <= rating ? "currentColor" : "none"} /></button>
        ))}
      </div>
      <div><label className={label} htmlFor="peer-strengths">Strengths</label><textarea id="peer-strengths" rows={2} className={input} value={strengths} onChange={(e) => setStrengths(e.target.value)} /></div>
      <div><label className={label} htmlFor="peer-improve">Improvements</label><textarea id="peer-improve" rows={2} className={input} value={improvements} onChange={(e) => setImprovements(e.target.value)} /></div>
      {error ? <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">{error}</p> : null}
      <button className={btnPrimary} disabled={peerFeedback.isPending} onClick={submit}>{peerFeedback.isPending ? "Submitting…" : "Submit Feedback"}</button>
    </section>
  );
}
