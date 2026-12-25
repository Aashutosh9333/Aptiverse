"use client";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function DeleteCollectionDialog() {
  const collections = useResearchStore((s) => s.collections);
  const activeCollectionId = useResearchStore((s) => s.activeCollectionId);
  const deleteCollection = useResearchStore((s) => s.deleteCollection);
  const setDialog = useResearchStore((s) => s.setDialog);
  const collection = collections.find((c) => c.id === activeCollectionId);
  if (!collection) return null;
  return (
    <DialogShell title="Delete collection?" onClose={() => setDialog(null)}>
      <p className="text-sm text-muted">
        “{collection.name}” will be deleted{collection.visibility === "shared" ? " for all members" : ""}.
        Papers themselves stay in each member&apos;s personal library.
      </p>
      <div className="mt-5 flex gap-2">
        <Btn className="flex-1" onClick={() => setDialog(null)}>Cancel</Btn>
        <Btn variant="danger" className="flex-1" onClick={() => { deleteCollection(collection.id); setDialog(null); }}>
          Delete collection
        </Btn>
      </div>
    </DialogShell>
  );
}
