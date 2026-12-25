"use client";
import { useAcademicFiltersStore } from "../store/academic-filters.store";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useStudents() {
  const students = useInstitutionStore((s) => s.students);
  const departmentId = useAcademicFiltersStore((s) => s.departmentId);
  const search = useAcademicFiltersStore((s) => s.search);
  const filtered = students.filter((x) => (departmentId === "all" || x.departmentId === departmentId) && (x.name + x.email).toLowerCase().includes(search.toLowerCase()));
  return { students, filtered };
}
