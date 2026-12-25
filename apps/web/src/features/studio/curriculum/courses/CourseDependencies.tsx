"use client";
import { useCourses } from "../hooks/useCourses";
import type { Course } from "../types/course.types";
export function CourseDependencies({ course }: { course: Course }) {
  const { all } = useCourses();
  if (!course.prerequisites.length) return <span className="text-xs text-muted">No prerequisites</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {course.prerequisites.map((id) => (
        <span key={id} className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-medium text-muted">
          after {all.find((c) => c.id === id)?.title ?? id}
        </span>
      ))}
    </span>
  );
}
