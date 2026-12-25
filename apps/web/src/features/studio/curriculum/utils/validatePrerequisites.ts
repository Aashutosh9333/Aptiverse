import type { TreeNode } from "../types/curriculum.types";
/** Prerequisites must reference earlier nodes and must not form cycles. */
export function validatePrerequisites(nodes: TreeNode[]): string[] {
  const order: string[] = [];
  const byId = new Map<string, TreeNode>();
  const walk = (list: TreeNode[]) => list.forEach((n) => { order.push(n.id); byId.set(n.id, n); walk(n.children ?? []); });
  walk(nodes);
  const errors: string[] = [];
  for (const id of order) {
    const node = byId.get(id)!;
    for (const pre of node.prerequisites ?? []) {
      if (!byId.has(pre)) errors.push(`"${node.title}" depends on missing node ${pre}.`);
      else if (order.indexOf(pre) >= order.indexOf(id)) errors.push(`"${node.title}" must come after "${byId.get(pre)!.title}".`);
    }
  }
  return errors;
}
