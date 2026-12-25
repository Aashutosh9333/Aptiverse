"use client";
import type { ResearchPaper } from "../../types/research.types";
import { EmptyLibraryState } from "../states/EmptyLibraryState";
import { PaperListItem } from "./PaperListItem";
export function PaperList({ papers }: { papers: ResearchPaper[] }) {
  if (!papers.length) return <EmptyLibraryState />;
  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {papers.map((paper) => <PaperListItem key={paper.id} paper={paper} />)}
    </div>
  );
}
