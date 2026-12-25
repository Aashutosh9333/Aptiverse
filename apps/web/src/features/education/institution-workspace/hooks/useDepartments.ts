"use client";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useDepartments() {
  const departments = useInstitutionStore((s) => s.departments);
  return { departments, byId: (id: string) => departments.find((d) => d.id === id) };
}
