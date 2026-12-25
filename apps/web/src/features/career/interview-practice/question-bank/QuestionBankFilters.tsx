"use client";
import { allTopics } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { input } from "../components/interview-ui";

export interface BankFilter { query: string; topic: string; difficulty: string; savedOnly: boolean }
export function QuestionBankFilters({ filter, onChange }: { filter: BankFilter; onChange: (f: BankFilter) => void }) {
  const { mode, bankQuestions } = useInterviewStore();
  const topics = mode === "live"
    ? [...new Set(bankQuestions.map((q) => q.topic))].sort()
    : allTopics;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Search questions" className={`${input} max-w-56`} placeholder="Search questions…" value={filter.query} onChange={(e) => onChange({ ...filter, query: e.target.value })} />
      <select aria-label="Topic" className={`${input} w-auto`} value={filter.topic} onChange={(e) => onChange({ ...filter, topic: e.target.value })}>
        <option value="all">All topics</option>
        {topics.map((t) => <option key={t}>{t}</option>)}
      </select>
      <select aria-label="Difficulty" className={`${input} w-auto`} value={filter.difficulty} onChange={(e) => onChange({ ...filter, difficulty: e.target.value })}>
        <option value="all">All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option>
      </select>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={filter.savedOnly} onChange={(e) => onChange({ ...filter, savedOnly: e.target.checked })} className="h-4 w-4 accent-[var(--primary-filled)]" />Saved only
      </label>
    </div>
  );
}
