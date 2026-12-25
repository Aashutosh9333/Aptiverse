import type { ResearchCollection } from "../types/research.types";
export interface CollectionNode extends ResearchCollection { children: CollectionNode[]; }
export function buildCollectionTree(collections: ResearchCollection[]): CollectionNode[] {
  const nodes = new Map<string, CollectionNode>(collections.map((c) => [c.id, { ...c, children: [] }]));
  const roots: CollectionNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node); else roots.push(node);
  }
  return roots;
}
