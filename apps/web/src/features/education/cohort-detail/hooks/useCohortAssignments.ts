"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohortAssignments() {
  const assignments = useCohortStore((s) => s.assignments);
  const submissions = useCohortStore((s) => s.submissions);
  return { assignments, submissions };
}
