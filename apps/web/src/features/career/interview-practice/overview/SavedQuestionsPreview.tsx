"use client";
import { ChevronRight } from "lucide-react";
import { questionBank } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { card } from "../components/interview-ui";

export function SavedQuestionsPreview() {
  const { savedIds, setQuestionDetail, setTab, mode, bankQuestions } = useInterviewStore();
  const saved = (mode === "live" ? bankQuestions : questionBank).filter((q) => savedIds.includes(q.id));
  return (
    <section className={card}>
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="font-display font-bold text-ink">Saved Questions</h3>
        <button className="text-sm font-medium text-primary" onClick={() => setTab("question-bank")}>View Question Bank</button>
      </div>
      <ul className="divide-y divide-border">
        {saved.map((q) => (
          <li key={q.id}>
            <button className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm text-ink hover:text-primary" onClick={() => setQuestionDetail(q.id)}>
              {q.title}<ChevronRight size={15} className="shrink-0 text-muted" />
            </button>
          </li>
        ))}
        {saved.length === 0 ? <li className="py-3 text-sm text-muted">No saved questions yet.</li> : null}
        {mode === "live" ? <li className="py-2 text-xs text-muted">Bookmarks are saved on this device.</li> : null}
      </ul>
    </section>
  );
}
