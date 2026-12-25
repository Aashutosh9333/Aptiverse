"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, btnPrimary } from "../components/interview-ui";

export function InterviewRoundNavigator() {
  const { session, setRound, setIndex } = useInterviewStore();
  if (!session) return null;
  const perRound = Math.ceil(session.questions.length / session.rounds.length);
  const go = (r: number) => { setRound(r); setIndex(Math.min(session.questions.length - 1, r * perRound)); };
  return (
    <div className="flex flex-wrap gap-2">
      {session.rounds.map((r, i) => (
        <button key={r} className={i === session.round ? btnPrimary : btnGhost} onClick={() => go(i)}>Round {i + 1}: {r}</button>
      ))}
    </div>
  );
}
