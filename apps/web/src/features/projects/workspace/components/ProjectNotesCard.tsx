import type { ProjectNote } from "../types/workspace.types";

export interface ProjectNotesCardProps {
  notes: ProjectNote[];
  onAddNote: () => void;
  onOpenNotes: () => void;
}

export function ProjectNotesCard({ notes, onAddNote, onOpenNotes }: ProjectNotesCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display font-bold">Project Notes</h2>
      <button onClick={onAddNote} className="text-sm font-semibold text-primary">+ Add Note</button></div>
      {notes.length === 0 ? <p className="mt-2 text-sm text-muted">No project notes yet.</p> : null}
      <ul className="mt-2 divide-y divide-border">{notes.slice(0, 3).map((n) => (
        <li key={n.id} className="flex justify-between py-2.5 text-sm"><span>{n.t}</span><span className="text-muted">{n.when}</span></li>
      ))}</ul>
      <button onClick={onOpenNotes} className="mt-2 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold">Open Notes</button>
    </article>
  );
}
