"use client";
import { Folder, Users } from "lucide-react";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { useSelectionStore } from "../../store/research-selection.store";
import { useResearchStore } from "../../store/research-ui.store";
export function AddToCollectionDialog() {
  const collections = useResearchStore((s) => s.collections);
  const dialogPaperId = useResearchStore((s) => s.dialogPaperId);
  const papers = useResearchStore((s) => s.papers);
  const addToCollection = useResearchStore((s) => s.addToCollection);
  const setDialog = useResearchStore((s) => s.setDialog);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const clearSelection = useSelectionStore((s) => s.clear);
  const paperIds = selectedIds.length > 1 ? selectedIds : dialogPaperId ? [dialogPaperId] : [];
  const first = papers.find((p) => p.id === paperIds[0]);
  return (
    <DialogShell title="Add to collection" onClose={() => setDialog(null)}>
      <p className="text-sm text-muted">
        {paperIds.length > 1 ? `${paperIds.length} selected papers` : first ? `“${first.title}”` : "Paper"}
        {" "}will be added to the collection you choose. Private notes stay private.
      </p>
      <ul className="mt-4 space-y-1.5">
        {collections.map((collection) => {
          const already = first?.collectionIds.includes(collection.id);
          const Icon = collection.visibility === "shared" ? Users : Folder;
          return (
            <li key={collection.id}>
              <button type="button" disabled={already && paperIds.length === 1}
                onClick={() => { paperIds.forEach((id) => addToCollection(id, collection.id)); clearSelection(); setDialog(null); }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-border px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-primary disabled:opacity-50">
                <Icon aria-hidden className="h-4 w-4 text-muted" />
                <span className="flex-1">{collection.name}</span>
                <span className="text-xs capitalize text-muted">{already && paperIds.length === 1 ? "Already added" : collection.visibility}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Btn variant="soft" className="mt-4 w-full" onClick={() => { setDialog(null); setDrawer("create-collection"); }}>
        Create a new collection
      </Btn>
    </DialogShell>
  );
}
