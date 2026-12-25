"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, btnPrimary, Dialog } from "../components/interview-ui";

export function EndSessionDialog() {
  const { endOpen, setFlag, endSession, session, busy } = useInterviewStore();
  if (!endOpen || !session) return null;
  const answered = session.questions.filter((q) => session.answers[q.id]?.trim() || session.selectedOptions?.[q.id]?.length || session.codeAnswers?.[q.id]?.code?.trim()).length;
  return (
    <Dialog title="End interview and generate feedback?" onClose={() => setFlag("endOpen", false)}>
      <p className="text-sm text-muted">You answered {answered} of {session.questions.length} questions. {session.live ? "Submitting sends your answers for server evaluation; the report shows criteria scores and contributions. Practice ratings are not hiring predictions." : "A simulated rubric feedback report will be generated from your answers. Practice ratings are not hiring predictions."}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className={btnGhost} onClick={() => setFlag("endOpen", false)}>Continue Interview</button>
        <button className={btnPrimary} disabled={Boolean(busy)} onClick={endSession}>{busy ?? "End & View Feedback"}</button>
      </div>
    </Dialog>
  );
}
