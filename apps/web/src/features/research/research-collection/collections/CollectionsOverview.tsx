"use client";
import { Folder, FolderPlus, Users } from "lucide-react";
import { useResearchCollections } from "../../hooks/useResearchCollections";
import { Btn, Card } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function CollectionsOverview() {
  const { collections, countFor } = useResearchCollections();
  const openCollection = useResearchStore((s) => s.openCollection);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 font-display text-2xl font-bold text-ink">Collections</h2>
        <Btn variant="primary" onClick={() => setDrawer("create-collection")}>
          <FolderPlus aria-hidden className="h-4 w-4" />New Collection</Btn>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((collection) => {
          const Icon = collection.visibility === "shared" ? Users : Folder;
          return (
            <Card key={collection.id} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Icon aria-hidden className="h-5 w-5 text-primary" />
                <h3 className="min-w-0 flex-1 truncate font-display font-bold text-ink">{collection.name}</h3>
                <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold capitalize text-muted">
                  {collection.visibility}</span>
              </div>
              <p className="line-clamp-2 flex-1 text-sm text-muted">{collection.description || "No description."}</p>
              <p className="text-xs text-muted">
                {collection.declaredCount} papers (design total) · {countFor(collection.id)} in sample subset
                {collection.visibility === "shared" ? ` · ${collection.members.length} members` : ""}
              </p>
              <Btn variant="soft" onClick={() => openCollection(collection.id)}>Open collection</Btn>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
