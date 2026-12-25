"use client";
import { Users } from "lucide-react";
import { Btn, Card, SampleBadge } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionPermissions } from "./CollectionPermissions";
export function SharedCollections() {
  const collections = useResearchStore((s) => s.collections);
  const openCollection = useResearchStore((s) => s.openCollection);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const shared = collections.filter((c) => c.visibility === "shared");
  return (
    <div className="space-y-5">
      {shared.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {shared.map((collection) => (
            <Card key={collection.id} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Users aria-hidden className="h-5 w-5 text-primary" />
                <h3 className="font-display text-lg font-bold text-ink">{collection.name}</h3>
                <SampleBadge>Shared with you</SampleBadge>
              </div>
              <p className="text-sm text-muted">{collection.description}</p>
              <p className="text-xs text-muted">
                {collection.declaredCount} papers (design total) · {collection.members.length} members ·
                owner {collection.members.find((m) => m.role === "owner")?.name ?? "—"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Btn variant="primary" onClick={() => openCollection(collection.id)}>Open collection</Btn>
                <Btn onClick={() => { openCollection(collection.id); setDrawer("manage-members"); }}>Manage members</Btn>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card><p className="text-sm text-muted">No shared collections yet. Create one with New Collection and set visibility to Shared.</p></Card>
      )}
      <Card className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">Shared collection permissions</h3>
        <CollectionPermissions />
        <p className="text-xs text-muted">Permissions are advisory in this prototype; the backend must enforce them per member.</p>
      </Card>
    </div>
  );
}
