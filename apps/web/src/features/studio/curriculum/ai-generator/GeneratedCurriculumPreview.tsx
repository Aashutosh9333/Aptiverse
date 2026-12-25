"use client";
import type { GeneratedCourse } from "../hooks/useAICurriculumGeneration";
import { GeneratedCourseCard } from "./GeneratedCourseCard";
export function GeneratedCurriculumPreview({ courses }: { courses: GeneratedCourse[] }) {
  return <div className="space-y-3">{courses.map((c, i) => <GeneratedCourseCard key={c.title} course={c} index={i} />)}</div>;
}
