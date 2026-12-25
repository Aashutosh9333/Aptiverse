"use client";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { LearningPathTableRow } from "./LearningPathTableRow";
export function LearningPathTable() {
  const { visible, pageItems, pageCount } = useLearningPaths();
  const s = useCurriculumStore();
  if (!visible.length) return <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">No learning paths match. Clear search or filters to see the catalogue.</div>;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full sm:min-w-[560px] text-left">
          <thead><tr className="text-xs font-semibold text-muted">
            <th className="px-4 py-3">Learning Path</th><th className="hidden px-4 py-3 md:table-cell">Content</th>
            <th className="px-4 py-3">Status</th><th className="hidden px-4 py-3 md:table-cell">Updated</th><th className="px-2 py-3"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody>{pageItems.map((p) => <LearningPathTableRow key={p.id} path={p} />)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm text-muted">
        <span>Showing {(s.page - 1) * 8 + 1}–{Math.min(s.page * 8, visible.length)} of {visible.length} learning paths</span>
        <div className="flex items-center gap-1">
          <button disabled={s.page <= 1} onClick={() => s.set({ page: s.page - 1 })} className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <button key={n} onClick={() => s.set({ page: n })} className={`rounded-lg px-3 py-1.5 font-semibold ${s.page === n ? "bg-primary-filled text-white" : "border border-border"}`}>{n}</button>
          ))}
          <button disabled={s.page >= pageCount} onClick={() => s.set({ page: s.page + 1 })} className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}
