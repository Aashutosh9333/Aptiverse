import { Pin, Plus, Search } from "lucide-react";
import type { Note, WorkspacePane } from "../types/notes.types";
interface Props {
  pane: WorkspacePane; notesCount: number; visible: Note[]; active: string;
  query: string; filter: string;
  onNewNote: () => void; onQuery: (q: string) => void; onFilter: (f: string) => void; onActive: (t: string) => void;
}

export function NotesList({ pane, notesCount, visible, active, query, filter, onNewNote, onQuery, onFilter, onActive }: Props) {
  return (
    <section className={`${pane === "notes" ? "block" : "hidden"} rounded-2xl border border-border bg-surface p-4 xl:sticky xl:top-24 xl:block`}>
            <div className="flex items-start justify-between">
              <div><h2 className="font-display text-lg font-bold">JavaScript</h2><p className="text-sm text-muted">{notesCount + 4} notes</p></div>
              <button onClick={onNewNote} aria-label="New note" className="rounded-lg p-2 text-muted hover:bg-surface-subtle hover:text-ink"><Plus size={18} /></button>
            </div>
            <label className="mt-3 flex items-center gap-2 rounded-[10px] border border-border bg-canvas px-3 py-2.5 text-sm">
              <Search size={15} className="text-muted" />
              <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search notes..." className="w-full bg-transparent outline-none placeholder:text-muted" />
            </label>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex rounded-lg bg-surface-subtle p-0.5 text-sm">
                {["All", "Notes", "Snippets"].map((f) => (
                  <button key={f} onClick={() => onFilter(f)} className={`rounded-md px-3 py-1 font-medium ${filter === f ? "bg-surface font-semibold shadow-sm" : "text-muted"}`}>{f}</button>
                ))}
              </div>
              <span className="text-xs font-medium text-muted">Last modified ▾</span>
            </div>
            <p className="mt-4 flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-muted"><Pin size={12} />Pinned</p>
            <div className="mt-2 space-y-2">
              {visible.filter((n) => n.pinned).map((n) => (
                <button key={n.title} onClick={() => onActive(n.title)}
                  className={`w-full rounded-xl border-l-[3px] p-3 text-left ${active === n.title ? "border-primary bg-pill/70" : "border-transparent hover:bg-surface-subtle"}`}>
                  <span className="flex items-start justify-between gap-2"><b className="text-sm">{n.title}</b><Pin size={13} className="shrink-0 text-primary" /></span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">{n.excerpt}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-1.5">
                    {n.tags?.map((t) => <span key={t} className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary-strong">{t}</span>)}
                    <span className="ml-auto text-[11px] text-muted">{n.when}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Recent Notes</p>
            <div className="mt-2 space-y-1">
              {visible.filter((n) => !n.pinned).map((n) => (
                <button key={n.title} onClick={() => onActive(n.title)}
                  className={`w-full rounded-xl p-3 text-left ${active === n.title ? "bg-pill/70" : "hover:bg-surface-subtle"}`}>
                  <b className="block text-sm font-semibold">{n.title}</b>
                  <span className="mt-0.5 line-clamp-1 block text-xs text-muted">{n.excerpt}</span>
                  <span className="mt-1 block text-[11px] text-muted">{n.when}</span>
                </button>
              ))}
              {visible.length === 0 ? <p className="p-3 text-sm text-muted">No notes match “{query}”.</p> : null}
            </div>
          </section>
  );
}
