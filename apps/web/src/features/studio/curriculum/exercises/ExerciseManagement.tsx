"use client";
import { Plus } from "lucide-react";
import { Btn } from "../components/studio-ui";
import { useExercises } from "../hooks/useExercises";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { ExercisePreview } from "./ExercisePreview";
import { ExerciseTable } from "./ExerciseTable";
export function ExerciseManagement() {
  const s = useCurriculumStore();
  const { exercises } = useExercises();
  return (
    <section className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Exercise Management</h2>
        <Btn variant="primary" onClick={() => s.set({ editingExerciseId: null, drawer: "exercise-editor" })}><Plus size={15} /> Create Exercise</Btn>
      </div>
      <ExerciseTable />
      {exercises[0] && <><h3 className="font-display text-sm font-bold text-ink">Learner Preview</h3><ExercisePreview exercise={exercises[0]} /></>}
    </section>
  );
}
