"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohortAnalytics() {
  const activity = useCohortStore((s) => s.activity);
  const distribution = useCohortStore((s) => s.distribution);
  const techCoverage = useCohortStore((s) => s.techCoverage);
  return { activity, distribution, techCoverage };
}
