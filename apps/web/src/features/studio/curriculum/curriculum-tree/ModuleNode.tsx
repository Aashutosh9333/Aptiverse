"use client";
import { Layers } from "lucide-react";
import type { TreeNode } from "../types/curriculum.types";
import { StatusBadge } from "../components/studio-ui";
import { TreeNodeActions } from "./TreeNodeActions";
export function ModuleNode({ node }: { node: TreeNode }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <Layers size={15} className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{node.title}</span>
      {node.meta && <span className="hidden shrink-0 text-xs text-muted sm:inline">{node.meta}</span>}
      {node.status && <StatusBadge status={node.status} />}
      <TreeNodeActions node={node} />
    </div>
  );
}
