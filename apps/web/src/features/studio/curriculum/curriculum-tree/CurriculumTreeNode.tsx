"use client";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { TreeNode } from "../types/curriculum.types";
import { CourseNode } from "./CourseNode";
import { ExerciseNode } from "./ExerciseNode";
import { LessonNode } from "./LessonNode";
import { ModuleNode } from "./ModuleNode";
import { ResourceNode } from "./ResourceNode";
import { TopicNode } from "./TopicNode";
const RENDER = { course: CourseNode, module: ModuleNode, topic: TopicNode, lesson: LessonNode, exercise: ExerciseNode, resource: ResourceNode };
export function CurriculumTreeNode({ node, depth }: { node: TreeNode; depth: number }) {
  const s = useCurriculumStore();
  const hasChildren = !!node.children?.length;
  const expanded = s.expanded.includes(node.id);
  const Body = RENDER[node.kind];
  return (
    <div style={{ paddingLeft: depth * 18 }}
      className={`flex items-center gap-1 rounded-lg px-2 py-1.5 ${node.kind === "exercise" ? "bg-pill/60" : ""} ${node.kind === "course" ? "border border-border bg-surface-subtle/60" : ""}`}>
      {hasChildren
        ? <button aria-label={`${expanded ? "Collapse" : "Expand"} ${node.title}`} onClick={() => s.toggleNode(node.id)} className="shrink-0 rounded p-0.5 text-muted hover:bg-surface-subtle">{expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>
        : <span className="w-5 shrink-0" />}
      <Body node={node} />
    </div>
  );
}
