"use client";
import { Drawer } from "../components/studio-ui";
import { LearningPathForm } from "../learning-paths/LearningPathForm";
import { nextId, useCurriculumStore } from "../store/curriculum-ui.store";
export function CreateLearningPathDrawer() {
  const s = useCurriculumStore();
  if (s.drawer !== "create-path") return null;
  return (
    <Drawer title="Create Learning Path" onClose={() => s.set({ drawer: null })}>
      <LearningPathForm submitLabel="Create Draft Path" onSubmit={(v) => s.addPath({
        id: nextId("LP"), ...v, author: "You", courses: 0, modules: 0, lessons: 0, exercises: 0,
        hours: 0, status: "Draft", version: "v0.1", updated: "",
      })} />
    </Drawer>
  );
}
