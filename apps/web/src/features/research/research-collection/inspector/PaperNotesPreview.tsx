"use client";
import { NotebookPen } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
export function PaperNotesPreview({ paper }: { paper: ResearchPaper }) {
  const notes = useResearchStore((s) => s.notes);
  const setTab = useResearchStore((s) => s.setTab);
  const mine = notes.filter((n) => n.paperId === paper.id);
  return (
    <section>
      <h3 className="font-display text-[15px] font-bold text-ink">Your notes <span className="text-muted">({paper.annotations} annotations)</span></h3>
      {mine.length ? mine.map((note) => (
        <button key={note.id} type="button" onClick={() => setTab("notes")}
          className="mt-2 block w-full rounded-xl border border-border p-3 text-left hover:border-primary">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            <NotebookPen aria-hidden className="h-4 w-4 text-primary" />{note.title}</span>
          <span className="mt-1 line-clamp-2 block text-sm text-muted">{note.body}</span>
        </button>
      )) : <p className="mt-1.5 text-sm text-muted">No notes yet. Open the Paper Notebook (P36) to annotate.</p>}
    </section>
  );
}
