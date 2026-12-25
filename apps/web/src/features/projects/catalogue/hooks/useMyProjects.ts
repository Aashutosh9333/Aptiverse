"use client";
import type { MyProjectItem } from "../services/projects.api";

/** Derived counts from the real my-projects response. */
export function useMyProjects(items: MyProjectItem[]) {
  return {
    activeCount: items.filter((i) => i.status === "active").length,
    completedCount: items.filter((i) => i.status === "completed").length,
    verifiedCount: items.filter((i) => i.verified).length,
  };
}
