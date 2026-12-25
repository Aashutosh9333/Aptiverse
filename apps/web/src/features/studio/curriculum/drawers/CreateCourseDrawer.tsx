"use client";
import { Drawer } from "../components/studio-ui";
import { CourseForm } from "../courses/CourseForm";
import { nextId, useCurriculumStore } from "../store/curriculum-ui.store";
export function CreateCourseDrawer() {
  const s = useCurriculumStore();
  if (s.drawer !== "create-course") return null;
  return (
    <Drawer title="Create Course" onClose={() => s.set({ drawer: null })}>
      <CourseForm submitLabel="Create Draft Course" onSubmit={(v) => s.addCourse({
        id: nextId("CRS"), ...v, modules: 0, lessons: 0, hours: 0, status: "Draft",
        version: "v0.1", updated: "", usedInPaths: [], prerequisites: [],
      })} />
    </Drawer>
  );
}
