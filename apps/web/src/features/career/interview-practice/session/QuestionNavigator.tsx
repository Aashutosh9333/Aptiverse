"use client";
import { useInterviewStore } from "../store/interview-ui.store";

export function QuestionNavigator() {
  const { session, setIndex } = useInterviewStore();
  if (!session) return null;
  return (
    <nav aria-label="Questions" className="flex flex-wrap gap-2">
      {session.questions.map((q, i) => {
        const answered = Boolean(session.answers[q.id]?.trim()) || Boolean(session.selectedOptions?.[q.id]?.length) || Boolean(session.codeAnswers?.[q.id]?.code?.trim());
        return (
          <button key={q.id} onClick={() => setIndex(i)} aria-current={i === session.index}
            className={`relative h-9 w-9 rounded-[10px] border text-sm font-semibold ${i === session.index ? "border-primary bg-primary-filled text-white" : answered ? "border-success bg-success-soft text-success-strong" : "border-border bg-surface text-muted"}`}>
            {i + 1}{session.marked?.[q.id] ? <span aria-label="marked" className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-warning" /> : null}
          </button>
        );
      })}
      <span className="ml-2 self-center text-xs text-muted">{session.questions.filter((qq) => session.answers[qq.id]?.trim() || session.selectedOptions?.[qq.id]?.length || session.codeAnswers?.[qq.id]?.code?.trim()).length} of {session.questions.length} answered</span>
    </nav>
  );
}
