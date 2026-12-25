"use client";
import { Plus } from "lucide-react";
import { Btn } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { AttachExistingCourse } from "./AttachExistingCourse";
import { CourseTable } from "./CourseTable";
export function CourseManagement() {
  const set = useCurriculumStore((s) => s.set);
  return (
    <section className="mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink">Course Management</h2>
        <Btn variant="primary" onClick={() => set({ drawer: "create-course" })}><Plus size={15} /> Create Course</Btn>
      </div>
      <CourseTable />
      <AttachExistingCourse />
    </section>
  );
}
