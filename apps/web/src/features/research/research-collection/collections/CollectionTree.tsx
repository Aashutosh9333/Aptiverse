"use client";
import { useResearchCollections } from "../../hooks/useResearchCollections";
import { useResearchStore } from "../../store/research-ui.store";
import { CollectionTreeItem } from "./CollectionTreeItem";
export function CollectionTree({ visibility }: { visibility: "personal" | "shared" }) {
  const { tree } = useResearchCollections();
  const activeCollectionId = useResearchStore((s) => s.activeCollectionId);
  const view = useResearchStore((s) => s.view);
  const openCollection = useResearchStore((s) => s.openCollection);
  const nodes = tree.filter((n) => n.visibility === visibility);
  if (!nodes.length) return <p className="px-3 py-2 text-sm text-muted">No {visibility} collections yet.</p>;
  return (
    <ul className="space-y-0.5">
      {nodes.map((node) => (
        <CollectionTreeItem key={node.id} node={node}
          active={view === "collection" && activeCollectionId === node.id} onOpen={openCollection} />
      ))}
    </ul>
  );
}
