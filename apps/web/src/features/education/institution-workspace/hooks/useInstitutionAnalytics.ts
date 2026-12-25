"use client";
import { useAcademicFiltersStore } from "../store/academic-filters.store";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useInstitutionAnalytics() {
  const range = useAcademicFiltersStore((s) => s.activityRange);
  const departments = useInstitutionStore((s) => s.departments);
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const activity = useInstitutionStore((s) => s.activity);
  const activityByRange = useInstitutionStore((s) => s.activityByRange);
  const outcomes = useInstitutionStore((s) => s.outcomes);
  const skills = useInstitutionStore((s) => s.skills);
  return { activity: activityByRange[range] ?? activity, outcomes, skills, departments, cohorts };
}
