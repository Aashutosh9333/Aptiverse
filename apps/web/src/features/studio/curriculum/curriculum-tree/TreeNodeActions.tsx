"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useCurriculumReorder } from "../hooks/useCurriculumReorder";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { NodeKind, TreeNode } from "../types/curriculum.types";
import { canContain } from "../utils/validateCurriculumHierarchy";
const CHILD: Partial<Record<NodeKind, NodeKind>> = { course: "module", module: "lesson", topic: "lesson" };
export function TreeNodeActions({ node }: { node: TreeNode }) {
  const s = useCurriculumStore();
  const { reorderMode, move } = useCurriculumReorder();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const childKind = CHILD[node.kind];
  const iconBtn = "rounded-md p-1 text-muted hover:bg-surface-subtle hover:text-ink";
  return (
    <span className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      {reorderMode && <>
        <button aria-label={`Move ${node.title} up`} className={iconBtn} onClick={() => move(node.id, -1)}><ArrowUp size={14} /></button>
        <button aria-label={`Move ${node.title} down`} className={iconBtn} onClick={() => move(node.id, 1)}><ArrowDown size={14} /></button>
      </>}
      {childKind && canContain(node.kind, childKind) && (
        <button aria-label={`Add ${childKind} to ${node.title}`} className={iconBtn} onClick={() => setAdding(!adding)}><Plus size={14} /></button>
      )}
      <button aria-label={`Remove ${node.title}`} className={iconBtn}
        onClick={() => s.set({ dialog: "remove", removeTarget: { id: node.id, title: node.title } })}><Trash2 size={14} /></button>
      {adding && childKind && (
        <span className="flex items-center gap-1">
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`New ${childKind} title`}
            className="w-44 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-ink outline-none focus:border-primary"
            onKeyDown={(e) => { if (e.key === "Enter" && title.trim()) { s.addNode(node.id, childKind, title.trim()); setTitle(""); setAdding(false); } }} />
          <button className="rounded-lg bg-primary-filled px-2 py-1 text-xs font-semibold text-white"
            onClick={() => { if (title.trim()) { s.addNode(node.id, childKind, title.trim()); setTitle(""); setAdding(false); } }}>Add</button>
        </span>
      )}
    </span>
  );
}
