"use client";
import { useMemo, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { questionBank } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { usePracticeQuestionSearch } from "../hooks/useInterview";
import { Badge, card, EmptyState } from "../components/interview-ui";
import { QuestionBankFilters, type BankFilter } from "./QuestionBankFilters";
import { CustomQuestionSet } from "./CustomQuestionSet";

export function InterviewQuestionBank() {
  const { savedIds, toggleSaved, setQuestionDetail, mode, bankQuestions } = useInterviewStore();
  const live = mode === "live";
  const [filter, setFilter] = useState<BankFilter>({ query: "", topic: "all", difficulty: "all", savedOnly: false });
  // Live: search text + difficulty go to the API; topic/saved filter locally.
  const search = usePracticeQuestionSearch(filter.query, filter.difficulty, live);
  const source = live ? (search.data ?? bankQuestions) : questionBank;
  const questions = useMemo(() => source.filter((q) =>
    (filter.topic === "all" || q.topic === filter.topic) &&
    (live || filter.difficulty === "all" || q.difficulty === filter.difficulty) &&
    (!filter.savedOnly || savedIds.includes(q.id)) &&
    (live || (q.title + q.prompt).toLowerCase().includes(filter.query.toLowerCase()))),
  [source, filter, savedIds, live]);
  return (
    <div className="space-y-6">
      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Question Bank</h2>
            {live ? <p className="text-xs text-muted">{source.length} questions from the server · answer keys are not provided</p> : null}
          </div>
          <QuestionBankFilters filter={filter} onChange={setFilter} />
        </div>
        {live && search.isLoading ? <p className="text-sm text-muted">Searching questions…</p> : null}
        {live && search.error ? (
          <p className="rounded-[10px] bg-error-soft px-3 py-2 text-sm text-error-strong">
            Question search failed: {search.error instanceof Error ? search.error.message : "unknown error"}
          </p>
        ) : null}
        {questions.length === 0 && !search.isLoading
          ? <EmptyState title="No questions match" desc={live && source.length === 0 ? "The server question bank is empty right now." : "Clear filters or unsave the saved-only toggle to see more questions."} />
          : (
            <ul className="divide-y divide-border">
              {questions.map((q) => (
                <li key={q.id} className="flex items-center gap-3 py-3">
                  <button className="flex-1 text-left" onClick={() => setQuestionDetail(q.id)}>
                    <span className="block text-sm font-medium text-ink">{q.title}</span>
                    <span className="mt-1 flex flex-wrap gap-2">
                      <Badge>{q.topic}</Badge><Badge>{q.difficulty}</Badge>
                      {q.kind ? <Badge>{q.kind}</Badge> : null}
                      {q.options?.length ? <Badge>{q.options.length} options</Badge> : null}
                    </span>
                  </button>
                  <button aria-label={savedIds.includes(q.id) ? "Unsave question" : "Save question"} onClick={() => toggleSaved(q.id)}
                    className={savedIds.includes(q.id) ? "text-primary" : "text-muted"}>
                    {savedIds.includes(q.id) ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                  </button>
                </li>
              ))}
            </ul>
          )}
      </section>
      <CustomQuestionSet />
    </div>
  );
}
