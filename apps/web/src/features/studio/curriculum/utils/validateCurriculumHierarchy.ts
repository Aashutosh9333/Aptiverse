import type { TreeNode } from "../types/curriculum.types";
const ALLOWED: Record<TreeNode["kind"], TreeNode["kind"][]> = {
  course: ["module"], module: ["topic", "lesson", "exercise", "resource"],
  topic: ["lesson", "exercise", "resource"], lesson: [], exercise: [], resource: [],
};
export function canContain(parent: TreeNode["kind"], child: TreeNode["kind"]): boolean {
  return ALLOWED[parent].includes(child);
}
export function validateHierarchy(nodes: TreeNode[]): string[] {
  const errors: string[] = [];
  const walk = (list: TreeNode[], parent?: TreeNode) => {
    for (const n of list) {
      if (parent && !canContain(parent.kind, n.kind)) errors.push(`"${n.title}" (${n.kind}) cannot sit inside "${parent.title}" (${parent.kind}).`);
      if (!n.title.trim()) errors.push("A node has an empty title.");
      walk(n.children ?? [], n);
    }
  };
  walk(nodes);
  return errors;
}
