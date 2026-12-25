"use client";
import { useCohortStore } from "../store/cohort-ui.store";
export function useCohortCurriculum() {
  const phases = useCohortStore((s) => s.phases);
  return { phases, current: phases.find((p) => p.state === "Current phase") };
}
