"use client";
import type { GeneratedCourse } from "../hooks/useAICurriculumGeneration";
export function GeneratedCourseCard({ course, index }: { course: GeneratedCourse; index: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="font-display text-sm font-bold text-ink">Course {index + 1}: {course.title}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{course.modules.map((m) => <li key={m}>{m}</li>)}</ul>
    </div>
  );
}
