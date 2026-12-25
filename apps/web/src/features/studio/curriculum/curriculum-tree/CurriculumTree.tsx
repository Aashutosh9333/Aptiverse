"use client";
import { TriangleAlert } from "lucide-react";
import { useCurriculumTree } from "../hooks/useCurriculumTree";
import { CurriculumTreeNode } from "./CurriculumTreeNode";
export function CurriculumTree() {
  const { rows, errors } = useCurriculumTree();
  return (
    <div>
      {errors.length > 0 && (
        <div className="mb-2 rounded-xl bg-warning-soft p-3 text-xs text-warning-strong">
          <p className="flex items-center gap-1.5 font-bold"><TriangleAlert size={14} /> Dependency validation</p>
          <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <div className="space-y-0.5">
        {rows.map(({ node, depth }) => <CurriculumTreeNode key={node.id} node={node} depth={depth} />)}
      </div>
      <p className="mt-2 text-xs text-muted">Edits apply to the draft revision only. Published versions stay immutable.</p>
    </div>
  );
}
