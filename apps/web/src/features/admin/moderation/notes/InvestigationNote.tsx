import type { CaseNote } from "../types/moderationCase.types";
export function InvestigationNote({ note, index }: { note: CaseNote; index: number }) {
  return (
    <article className="rounded-xl bg-surface-subtle p-3">
      <p className="flex justify-between text-xs text-muted">
        <span>Note {String(index + 1).padStart(2, "0")} · {note.author}</span><span>{note.time}</span>
      </p>
      <p className="mt-1 text-sm text-ink">{note.body}</p>
    </article>
  );
}
