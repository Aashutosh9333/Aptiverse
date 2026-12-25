"use client";
import { Pencil } from "lucide-react";
import { StatusBadge } from "../components/studio-ui";
import { useExercises } from "../hooks/useExercises";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ExerciseTable() {
  const { exercises } = useExercises();
  const s = useCurriculumStore();
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full sm:min-w-[680px] text-left">
        <thead><tr className="text-xs font-semibold text-muted">
          <th className="px-4 py-3">Exercise</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Lesson</th>
          <th className="px-4 py-3">Test Cases</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
        </tr></thead>
        <tbody>
          {exercises.map((e) => (
            <tr key={e.id} className="border-t border-border">
              <td className="px-4 py-3"><p className="font-display text-sm font-bold text-ink">{e.title}</p><p className="text-xs text-muted">{e.id} · {e.difficulty}</p></td>
              <td className="px-4 py-3 text-sm text-muted">{e.type}</td>
              <td className="px-4 py-3 text-sm text-muted">{e.lesson}</td>
              <td className="px-4 py-3 text-sm text-muted">{e.testCases.length} ({e.testCases.filter((c) => c.visibility === "Protected").length} protected)</td>
              <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
              <td className="px-4 py-3">
                <button onClick={() => s.set({ editingExerciseId: e.id, drawer: "exercise-editor" })}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline"><Pencil size={14} /> Edit</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
