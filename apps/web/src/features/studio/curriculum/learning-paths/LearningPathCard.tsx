"use client";
import { StatusBadge } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { LearningPath } from "../types/curriculum.types";
import { LearningPathActions } from "./LearningPathActions";
export function LearningPathCard({ path }: { path: LearningPath }) {
  const s = useCurriculumStore();
  return (
    <article onClick={() => s.set({ selectedPathId: path.id })}
      className={`cursor-pointer rounded-2xl border bg-surface p-4 ${s.selectedPathId === path.id ? "border-primary" : "border-border hover:bg-surface-subtle"}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-base font-bold text-ink">{path.title}</h3>
        <LearningPathActions path={path} />
      </div>
      <p className="mt-1 text-xs text-muted">{path.id} · {path.category} · {path.difficulty}</p>
      <p className="mt-2 text-sm text-muted">{path.courses} courses · {path.lessons} lessons · {path.hours} hrs</p>
      <div className="mt-3"><StatusBadge status={path.status} version={path.version} /></div>
    </article>
  );
}
