"use client";
import { Btn, Dialog } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function DuplicateCurriculumDialog() {
  const s = useCurriculumStore();
  const { selected } = useLearningPaths();
  if (s.dialog !== "duplicate" || !selected) return null;
  return (
    <Dialog title="Duplicate Learning Path" onClose={() => s.set({ dialog: null })}>
      <p className="text-sm text-muted">Create a draft copy of <strong className="text-ink">{selected.title}</strong>? Courses stay shared by reference; enrollments and progress are not copied.</p>
      <div className="mt-4 flex gap-2">
        <Btn variant="primary" onClick={() => s.duplicatePath(selected.id)}>Duplicate as Draft</Btn>
        <Btn onClick={() => s.set({ dialog: null })}>Cancel</Btn>
      </div>
    </Dialog>
  );
}
