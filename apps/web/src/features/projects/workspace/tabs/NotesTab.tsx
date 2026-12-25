import type { ProjectNote } from "../types/workspace.types";

export interface NotesTabProps {
  notes: ProjectNote[];
  onAddNote: () => void;
}

export function NotesTab({ notes, onAddNote }: NotesTabProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Project Notes</h2>
      <button onClick={onAddNote} className="text-sm font-semibold text-primary">+ Add Note</button></div>
      {notes.length === 0 ? <p className="mt-3 text-sm text-muted">No project notes yet.</p> : null}
      <ul className="mt-3 divide-y divide-border">{notes.map((n) => (
        <li key={n.id} className="flex justify-between py-3 text-sm"><span className="font-medium">{n.t}</span><span className="text-muted">{n.when}</span></li>
      ))}</ul>
    </article>
  );
}
