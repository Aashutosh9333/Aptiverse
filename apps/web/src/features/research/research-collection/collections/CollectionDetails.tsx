"use client";
import { ArrowLeft, Pencil, Trash2, Users } from "lucide-react";
import { Btn, Card, SampleBadge } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionPaperList } from "./CollectionPaperList";
export function CollectionDetails() {
  const collections = useResearchStore((s) => s.collections);
  const activeCollectionId = useResearchStore((s) => s.activeCollectionId);
  const papers = useResearchStore((s) => s.papers);
  const setView = useResearchStore((s) => s.setView);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const setDialog = useResearchStore((s) => s.setDialog);
  const collection = collections.find((c) => c.id === activeCollectionId);
  if (!collection) return null;
  const sampleCount = papers.filter((p) => p.collectionIds.includes(collection.id)).length;
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => setView("library")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden className="h-4 w-4" />Back to library
      </button>
      <Card>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-ink">{collection.name}</h2>
              <SampleBadge>{collection.visibility === "shared" ? "Shared collection" : "Personal collection"}</SampleBadge>
            </div>
            <p className="mt-1 text-sm text-muted">{collection.description || "No description."}</p>
            <p className="mt-2 text-xs text-muted">{collection.declaredCount} papers in design total · {sampleCount} in sample subset</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {collection.visibility === "shared" ? (
              <Btn onClick={() => setDrawer("manage-members")}><Users aria-hidden className="h-4 w-4" />Members ({collection.members.length})</Btn>
            ) : null}
            <Btn onClick={() => setDrawer("edit-collection")}><Pencil aria-hidden className="h-4 w-4" />Edit</Btn>
            <Btn variant="danger" onClick={() => setDialog("delete-collection")}><Trash2 aria-hidden className="h-4 w-4" />Delete</Btn>
          </div>
        </div>
      </Card>
      <CollectionPaperList collectionId={collection.id} collectionName={collection.name} />
    </div>
  );
}
