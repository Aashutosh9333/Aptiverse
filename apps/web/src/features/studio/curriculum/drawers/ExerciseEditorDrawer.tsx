"use client";
import { Drawer } from "../components/studio-ui";
import { ExerciseForm } from "../exercises/ExerciseForm";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ExerciseEditorDrawer() {
  const s = useCurriculumStore();
  if (s.drawer !== "exercise-editor") return null;
  const initial = s.exercises.find((e) => e.id === s.editingExerciseId);
  return (
    <Drawer title={initial ? "Edit Exercise" : "Create Exercise"} onClose={() => s.set({ drawer: null })}>
      <ExerciseForm initial={initial} onSubmit={s.upsertExercise} />
    </Drawer>
  );
}
