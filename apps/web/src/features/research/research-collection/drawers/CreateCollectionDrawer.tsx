"use client";
import { DrawerShell } from "../../shared/components/research-ui";
import { slugify } from "../../shared/utils/shared.utils";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionForm } from "../collections/CollectionForm";
export function CreateCollectionDrawer() {
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const createCollection = useResearchStore((s) => s.createCollection);
  const openCollection = useResearchStore((s) => s.openCollection);
  return (
    <DrawerShell title="New Collection" onClose={() => setDrawer(null)}>
      <CollectionForm initial={{ name: "", description: "", visibility: "personal" }} submitLabel="Create collection"
        onSubmit={(values) => {
          const id = `${slugify(values.name)}-${Date.now().toString(36)}`;
          createCollection({ id, ...values, parentId: null, declaredCount: 0,
            members: values.visibility === "shared"
              ? [{ id: "m-owner", name: "Alex Morgan", email: "alex@example.dev", role: "owner" }] : [] });
          setDrawer(null); openCollection(id);
        }} />
    </DrawerShell>
  );
}
