"use client";
import { DrawerShell } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionForm } from "../collections/CollectionForm";
export function EditCollectionDrawer() {
  const collections = useResearchStore((s) => s.collections);
  const activeCollectionId = useResearchStore((s) => s.activeCollectionId);
  const updateCollection = useResearchStore((s) => s.updateCollection);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const showToast = useResearchStore((s) => s.showToast);
  const collection = collections.find((c) => c.id === activeCollectionId);
  if (!collection) return null;
  return (
    <DrawerShell title="Edit Collection" onClose={() => setDrawer(null)}>
      <CollectionForm
        initial={{ name: collection.name, description: collection.description, visibility: collection.visibility }}
        submitLabel="Save changes"
        onSubmit={(values) => { updateCollection(collection.id, values); setDrawer(null); showToast("Collection updated (sample state)."); }} />
    </DrawerShell>
  );
}
