"use client";
import { MoreHorizontal, X } from "lucide-react";
import { FavoriteButton } from "../../shared/components/FavoriteButton";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
export function PaperInspectorHeader({ paper }: { paper: ResearchPaper }) {
  const toggleFavorite = useResearchStore((s) => s.toggleFavorite);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  return (
    <div className="flex items-center justify-between border-b border-border pb-3">
      <h2 className="font-display text-lg font-bold text-ink">Paper Details</h2>
      <div className="flex items-center">
        <FavoriteButton favorite={paper.favorite} onToggle={() => toggleFavorite(paper.id)} title={paper.title} />
        <button type="button" aria-label="Edit paper metadata" onClick={() => { selectPaper(paper.id); setDrawer("edit-metadata"); }}
          className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><MoreHorizontal aria-hidden className="h-4 w-4" /></button>
        <button type="button" aria-label="Close paper details" onClick={() => selectPaper("")}
          className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X aria-hidden className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
