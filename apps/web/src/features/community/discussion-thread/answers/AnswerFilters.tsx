"use client";
import { useCommunityStore } from "../../store/community-ui.store";
import type { AnswerFilter } from "../../types/answer.types";
const FILTERS: { id: AnswerFilter; label: string }[] = [
  { id: "all", label: "All Contributions" }, { id: "answers", label: "Answers Only" }, { id: "accepted", label: "Accepted Answer" },
];
export function AnswerFilters() {
  const filter = useCommunityStore((s) => s.filter);
  const set = useCommunityStore((s) => s.set);
  return (
    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Answer filters">
      {FILTERS.map((f) => (
        <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => set({ filter: f.id })}
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === f.id ? "bg-pill text-primary-strong" : "text-muted hover:bg-surface-subtle"}`}>{f.label}</button>
      ))}
    </div>
  );
}
