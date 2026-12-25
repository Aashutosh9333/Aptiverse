"use client";
import { useResearchStore } from "../../store/research-ui.store";
import { PaperListItem } from "../library/PaperListItem";
import { EmptyCollectionState } from "../states/EmptyCollectionState";
export function CollectionPaperList({ collectionId, collectionName }: { collectionId: string; collectionName: string }) {
  const papers = useResearchStore((s) => s.papers);
  const inCollection = papers.filter((p) => p.collectionIds.includes(collectionId) && !p.archived);
  if (!inCollection.length) return <EmptyCollectionState collectionName={collectionName} />;
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
      {inCollection.map((paper) => <PaperListItem key={paper.id} paper={paper} />)}
    </div>
  );
}
