"use client";
import { useMockStore } from "@/lib/mock/store";

/** Enrolment via dual-mode store (writes through API when signed in). */
export function useEnrollment() {
  const store = useMockStore();
  const slugFor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return {
    isEnrolled: (title: string) => store.enrolled.includes(slugFor(title)),
    enroll: (title: string) => store.enroll(slugFor(title)),
  };
}
