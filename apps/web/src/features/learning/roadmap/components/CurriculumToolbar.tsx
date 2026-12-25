import { CheckCircle2, Circle, Lock, PlayCircle, Search } from "lucide-react";
export function CurriculumToolbar({ open, query, onToggleAll, onQuery }: { open: string | null; query: string; onToggleAll: () => void; onQuery: (q: string) => void }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold">Course Curriculum</h2>
                    <p className="text-sm text-muted">18 modules · 120 lessons · 12 projects</p>
                  </div>
                  <button onClick={onToggleAll} className="rounded-[10px] border border-border px-3.5 py-2 text-sm font-semibold">{open ? "Collapse All" : "Expand All"}</button>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted">
                  <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-success" />Completed</span>
                  <span className="flex items-center gap-1.5"><PlayCircle size={14} className="text-primary" />In Progress</span>
                  <span className="flex items-center gap-1.5"><Circle size={14} />Not Started</span>
                  <span className="flex items-center gap-1.5"><Lock size={14} />Prerequisite Required</span>
                </div>
                <label className="mt-4 flex items-center gap-2 rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm">
                  <Search size={16} className="text-muted" />
                  <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search modules, topics or lessons…" className="w-full bg-transparent outline-none placeholder:text-muted" />
                </label>
              </section>
  );
}
