"use client";
import { useInstitutionStore } from "../store/institution-ui.store";
export function useInstructors() {
  const instructors = useInstitutionStore((s) => s.instructors);
  return { instructors, pendingReviews: instructors.reduce((a, i) => a + i.reviewsPending, 0) };
}
