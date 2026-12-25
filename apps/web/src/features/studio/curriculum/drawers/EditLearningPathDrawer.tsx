"use client";
import { Drawer } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { LearningPathForm } from "../learning-paths/LearningPathForm";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function EditLearningPathDrawer() {
  const s = useCurriculumStore();
  const { selected } = useLearningPaths();
  if (s.drawer !== "edit-path" || !selected) return null;
  return (
    <Drawer title="Edit Learning Path Details" onClose={() => s.set({ drawer: null })}>
      <p className="mb-4 text-xs text-muted">Changes land on draft revision {selected.draftVersion ?? "next"}; published {selected.version} stays immutable.</p>
      <LearningPathForm initial={selected} submitLabel="Save Draft Changes" onSubmit={(v) => {
        s.updatePath(selected.id, { ...v, draftVersion: selected.draftVersion ?? "v-next", updated: "" });
        s.set({ drawer: null }); s.notify("Draft changes saved.");
      }} />
    </Drawer>
  );
}
