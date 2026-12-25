"use client";
import { FolderOpen } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function EmptyCollectionState({ collectionName }: { collectionName: string }) {
  const setView = useResearchStore((s) => s.setView);
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
      <FolderOpen aria-hidden className="mx-auto h-10 w-10 text-muted" />
      <h3 className="mt-3 font-display text-lg font-bold text-ink">“{collectionName}” has no sample papers yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Use Collect on any paper in your library to add it here. Private notes never travel with a shared collection.</p>
      <Btn variant="soft" className="mt-4" onClick={() => setView("library")}>Browse library</Btn>
    </div>
  );
}
