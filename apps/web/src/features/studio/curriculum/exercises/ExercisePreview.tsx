"use client";
import { StatusBadge } from "../components/studio-ui";
import type { Exercise } from "../types/exercise.types";
export function ExercisePreview({ exercise }: { exercise: Exercise }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-ink">{exercise.title}</h3>
        <StatusBadge status={exercise.status} />
      </div>
      <p className="mt-1 text-xs text-muted">{exercise.type} · {exercise.difficulty} · Lesson: {exercise.lesson}</p>
      <p className="mt-2 text-sm text-ink">{exercise.instructions}</p>
      <ul className="mt-3 space-y-1 text-xs text-muted">
        {exercise.testCases.map((c) => (
          <li key={c.id} className="flex justify-between gap-2 rounded-lg bg-surface-subtle px-2 py-1.5">
            <span>{c.name || "Unnamed case"}</span>
            <span className="font-semibold">{c.visibility}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
