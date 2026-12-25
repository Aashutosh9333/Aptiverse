import type { FlatReply, Reply } from "../types/reply.types";
export function buildReplyTree(flat: FlatReply[]): Reply[] {
  const byId = new Map<string, Reply>();
  flat.forEach((r) => byId.set(r.id, { ...r, children: [] }));
  const roots: Reply[] = [];
  byId.forEach((node) => {
    const parent = byId.get(node.parentId);
    if (parent && parent.id !== node.id) parent.children.push(node); else roots.push(node);
  });
  return roots;
}
