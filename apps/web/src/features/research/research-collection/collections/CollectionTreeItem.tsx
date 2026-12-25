"use client";
import { Folder, Users } from "lucide-react";
import type { CollectionNode } from "../../utils/buildCollectionTree";
export function CollectionTreeItem({ node, active, onOpen, depth = 0 }: {
  node: CollectionNode; active: boolean; onOpen: (id: string) => void; depth?: number;
}) {
  const Icon = node.visibility === "shared" ? Users : Folder;
  return (
    <li>
      <button type="button" onClick={() => onOpen(node.id)} aria-current={active ? "page" : undefined}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        className={`flex w-full items-center gap-2 rounded-[10px] py-2 pr-3 text-left text-sm transition ${active
          ? "bg-pill font-semibold text-primary-strong" : "text-ink hover:bg-surface-subtle"}`}>
        <Icon aria-hidden className="h-4 w-4 shrink-0 text-muted" />
        <span className="min-w-0 flex-1 truncate">{node.name}</span>
        <span className="text-muted">{node.declaredCount}</span>
      </button>
      {node.children.length ? (
        <ul>{node.children.map((child) => (
          <CollectionTreeItem key={child.id} node={child} active={false} onOpen={onOpen} depth={depth + 1} />
        ))}</ul>
      ) : null}
    </li>
  );
}
