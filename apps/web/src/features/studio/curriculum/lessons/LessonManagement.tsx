"use client";
import { LessonTable } from "./LessonTable";
export function LessonManagement() {
  return (
    <section className="mt-4 space-y-4">
      <h2 className="font-display text-lg font-bold text-ink">Lesson Management</h2>
      <LessonTable />
    </section>
  );
}
