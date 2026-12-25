import type { TreeNode } from "../types/curriculum.types";
/** Flatten the tree into rows with depth, respecting the expanded set. */
export function flattenTree(nodes: TreeNode[], expanded: string[], depth = 0): { node: TreeNode; depth: number }[] {
  const rows: { node: TreeNode; depth: number }[] = [];
  for (const node of nodes) {
    rows.push({ node, depth });
    if (node.children?.length && expanded.includes(node.id)) rows.push(...flattenTree(node.children, expanded, depth + 1));
  }
  return rows;
}
export function allNodeIds(nodes: TreeNode[]): string[] {
  return nodes.flatMap((n) => [n.id, ...allNodeIds(n.children ?? [])]);
}
export function countKind(nodes: TreeNode[], kind: TreeNode["kind"]): number {
  return nodes.reduce((sum, n) => sum + (n.kind === kind ? 1 : 0) + countKind(n.children ?? [], kind), 0);
}
