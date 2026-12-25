"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { card, ProgressBar } from "../components/interview-ui";

export function MockInterviewSummary() {
  const session = useInterviewStore((s) => s.session);
  if (!session) return null;
  const perRound = Math.ceil(session.questions.length / session.rounds.length);
  return (
    <section className={card}>
      <h4 className="mb-3 font-display font-bold text-ink">Mock progress by round</h4>
      <div className="space-y-3">
        {session.rounds.map((r, i) => {
          const qs = session.questions.slice(i * perRound, (i + 1) * perRound);
          const done = qs.filter((q) => session.answers[q.id]?.trim() || session.selectedOptions?.[q.id]?.length || session.codeAnswers?.[q.id]?.code?.trim()).length;
          return (
            <div key={r}>
              <p className="mb-1 flex justify-between text-sm"><span className="text-ink">{r}</span><span className="text-muted">{done}/{qs.length} answered</span></p>
              <ProgressBar value={qs.length ? (done / qs.length) * 100 : 0} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
