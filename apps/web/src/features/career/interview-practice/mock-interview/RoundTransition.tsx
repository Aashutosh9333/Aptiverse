"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnPrimary, card } from "../components/interview-ui";

export function RoundTransition() {
  const { session, setRound, setIndex } = useInterviewStore();
  if (!session) return null;
  const perRound = Math.ceil(session.questions.length / session.rounds.length);
  const atBoundary = (session.index + 1) % perRound === 0 && session.round < session.rounds.length - 1;
  if (!atBoundary) return null;
  return (
    <section className={`${card} text-center`}>
      <h3 className="font-display font-bold text-ink">{session.rounds[session.round]} round complete</h3>
      <p className="mt-1 text-sm text-muted">Take a breath. Next: {session.rounds[session.round + 1]} round.</p>
      <button className={`${btnPrimary} mt-3`} onClick={() => { setRound(session.round + 1); setIndex(session.index + 1); }}>
        Start {session.rounds[session.round + 1]} Round
      </button>
    </section>
  );
}
