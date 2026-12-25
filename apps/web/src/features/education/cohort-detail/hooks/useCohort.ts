"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohort() {
  const tab = useCohortStore((s) => s.tab);
  const archived = useCohortStore((s) => s.archived);
  const info = useCohortStore((s) => s.info);
  const cohortId = useCohortStore((s) => s.cohortId);
  const cohort = info ?? { id: cohortId, code: "—", name: "Cohort", department: "—", semester: 1, academicYear: "—", start: "—", end: "—", capacity: 0, enrolled: 0, currentWeek: 0, durationWeeks: 0, learningPath: "—", status: "Active" };
  return { cohort: { ...cohort, status: archived ? "Archived" : cohort.status }, tab };
}
