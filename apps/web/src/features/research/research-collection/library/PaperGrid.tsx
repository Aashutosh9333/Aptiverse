"use client";
import { PaperCard } from "../../shared/components/PaperCard";
import { useResearchStore } from "../../store/research-ui.store";
import type { ResearchPaper } from "../../types/research.types";
import { EmptyLibraryState } from "../states/EmptyLibraryState";
export function PaperGrid({ papers }: { papers: ResearchPaper[] }) {
  const selectedPaperId = useResearchStore((s) => s.selectedPaperId);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const toggleFavorite = useResearchStore((s) => s.toggleFavorite);
  if (!papers.length) return <EmptyLibraryState />;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {papers.map((paper) => (
        <PaperCard key={paper.id} paper={paper} selected={selectedPaperId === paper.id}
          onSelect={() => selectPaper(paper.id)} onToggleFavorite={() => toggleFavorite(paper.id)} />
      ))}
    </div>
  );
}
