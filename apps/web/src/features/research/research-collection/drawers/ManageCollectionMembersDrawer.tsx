"use client";
import { DrawerShell } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionMembers } from "../collaboration/CollectionMembers";
import { CollectionPermissions } from "../collaboration/CollectionPermissions";
import { InviteResearchMember } from "../collaboration/InviteResearchMember";
export function ManageCollectionMembersDrawer() {
  const collections = useResearchStore((s) => s.collections);
  const activeCollectionId = useResearchStore((s) => s.activeCollectionId);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const collection = collections.find((c) => c.id === activeCollectionId && c.visibility === "shared")
    ?? collections.find((c) => c.visibility === "shared");
  if (!collection) return null;
  return (
    <DrawerShell title={`Members · ${collection.name}`} onClose={() => setDrawer(null)}>
      <div className="space-y-6">
        <CollectionMembers collection={collection} />
        <InviteResearchMember collectionId={collection.id} />
        <div>
          <h3 className="mb-2 font-display font-bold text-ink">What each role can do</h3>
          <CollectionPermissions />
        </div>
      </div>
    </DrawerShell>
  );
}
