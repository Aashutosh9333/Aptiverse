"use client";
import { create } from "zustand";
interface AcademicFiltersState {
  academicYear: string; semester: string; departmentId: string; search: string; activityRange: string;
  setAcademicYear: (v: string) => void; setSemester: (v: string) => void; setDepartmentId: (v: string) => void;
  setSearch: (v: string) => void; setActivityRange: (v: string) => void; reset: () => void;
}
export const useAcademicFiltersStore = create<AcademicFiltersState>((set) => ({
  academicYear: "2026–2027", semester: "Semester 2", departmentId: "all", search: "", activityRange: "30d",
  setAcademicYear: (academicYear) => set({ academicYear }),
  setSemester: (semester) => set({ semester }),
  setDepartmentId: (departmentId) => set({ departmentId }),
  setSearch: (search) => set({ search }),
  setActivityRange: (activityRange) => set({ activityRange }),
  reset: () => set({ departmentId: "all", search: "" }),
}));
