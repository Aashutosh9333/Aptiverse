"use client";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { useInterviewStore, flushAnswerSaves } from "../store/interview-ui.store";
import { btnGhost, btnPrimary } from "../components/interview-ui";

export function InterviewControls() {
  const { session, setIndex, setFlag, busy } = useInterviewStore();
  if (!session) return null;
  const last = session.index === session.questions.length - 1;
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <button className={btnGhost} disabled={session.index === 0} onClick={() => { void flushAnswerSaves(); setIndex(session.index - 1); }}><ArrowLeft size={15} />Previous</button>
      {last
        ? <button className={btnPrimary} disabled={Boolean(busy)} onClick={() => { void flushAnswerSaves(); setFlag("endOpen", true); }}><CheckCircle2 size={15} />Finish &amp; Get Feedback</button>
        : <button className={btnPrimary} onClick={() => { void flushAnswerSaves(); setIndex(session.index + 1); }}>Next Question<ArrowRight size={15} /></button>}
    </div>
  );
}
