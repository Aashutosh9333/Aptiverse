"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useGradebook() {
  const grades = useCohortStore((s) => s.grades);
  const setGrade = useCohortStore((s) => s.setGrade);
  const revisions = useCohortStore((s) => s.gradeRevisions);
  const gradebook = useCohortStore((s) => s.gradebook);
  return { grades, setGrade, revisions, gradebook };
}
