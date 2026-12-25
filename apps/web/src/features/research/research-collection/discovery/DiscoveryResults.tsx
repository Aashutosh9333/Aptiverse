"use client";
import { EmptyLibraryState } from "../states/EmptyLibraryState";
import type { ResearchPaper } from "../../types/research.types";
import { DiscoveryPaperCard } from "./DiscoveryPaperCard";
export function DiscoveryResults({ results, savedIds }: { results: ResearchPaper[]; savedIds: Set<string> }) {
  if (!results.length) return <EmptyLibraryState message="No sample discovery results match. Live providers are not connected yet." />;
  return (
    <div className="space-y-4">
      {results.map((paper) => <DiscoveryPaperCard key={paper.id} paper={paper} saved={savedIds.has(paper.id)} />)}
    </div>
  );
}
