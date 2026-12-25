"use client";
import { StatusBadge } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { LearningPath } from "../types/curriculum.types";
import { LearningPathActions } from "./LearningPathActions";
export function LearningPathTableRow({ path }: { path: LearningPath }) {
  const s = useCurriculumStore();
  const active = s.selectedPathId === path.id;
  return (
    <tr onClick={() => s.set({ selectedPathId: path.id })} className={`cursor-pointer border-t border-border ${active ? "bg-pill/50" : "hover:bg-surface-subtle"}`}>
      <td className="px-4 py-3">
        <p className={`font-display text-sm font-bold ${active ? "text-primary-strong" : "text-ink"}`}>{path.title}</p>
        <p className="text-xs text-muted">{path.id} · {path.category} · {path.difficulty}</p>
      </td>
      <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-muted md:table-cell">{path.courses} courses · {path.lessons} lessons</td>
      <td className="px-4 py-3"><StatusBadge status={path.status} version={path.version} /></td>
      <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-muted md:table-cell">{path.updated.replace(", 2026", "")}</td>
      <td className="px-2 py-3"><LearningPathActions path={path} /></td>
    </tr>
  );
}
