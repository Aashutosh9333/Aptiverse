"use client";
import { CourseCard } from "./CourseCard";
import type { Course } from "../types/catalogue.types";

/** List-view variant of a course row (same content, horizontal layout). */
export function CourseListItem(props: { c: Course; saved: boolean; onToggleSave: (title: string) => void }) {
  return <CourseCard {...props} grid={false} />;
}
