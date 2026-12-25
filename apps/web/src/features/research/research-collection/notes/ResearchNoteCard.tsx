"use client";
import { NotebookPen } from "lucide-react";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchNote } from "../../types/research.types";
export function ResearchNoteCard({ note }: { note: ResearchNote }) {
  const papers = useResearchStore((s) => s.papers);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const setTab = useResearchStore((s) => s.setTab);
  const paper = papers.find((p) => p.id === note.paperId);
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start gap-2.5">
        <NotebookPen aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <h3 className="font-display font-bold leading-snug text-ink">{note.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{note.body}</p>
          <p className="mt-3 text-xs text-muted">
            Updated {note.updatedAt}
            {paper ? (
              <> · on <button type="button" onClick={() => { selectPaper(paper.id); setTab("library"); }}
                className="font-medium text-primary hover:underline">{paper.title}</button></>
            ) : null}
          </p>
        </div>
      </div>
    </article>
  );
}
